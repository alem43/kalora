import { defineConfig, loadEnv } from "vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

function securityHeaders(apiUrl: string) {
  // "/api" (proxied, same origin) is already covered by 'self'.
  const api = apiUrl.startsWith("/") ? "" : new URL(apiUrl).origin;
  // Google Identity Services needs its script, button iframe, stylesheet and
  // credential endpoint; signed-in buttons show the account avatar.
  // 'unsafe-inline' is required for scripts until the SSR hydration scripts
  // carry a nonce, so this policy is reported, not enforced, for now.
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    "img-src 'self' data: https://*.googleusercontent.com",
    "font-src 'self'",
    `connect-src 'self' ${api} https://accounts.google.com/gsi/`,
    "frame-src https://accounts.google.com/gsi/",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");

  return {
    "Content-Security-Policy-Report-Only": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // Google sign-in opens a popup that must be able to message this window.
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=()",
  };
}

// Pages whose server-rendered HTML is identical for every visitor (auth and
// data are fetched in the browser), so Vercel's CDN may serve them from the
// edge. Listed one by one so the rule can never match /api/**: a cached API
// response would hand one user's data to the next.
const CDN_CACHED_PAGES = [
  "/",
  "/how-it-works",
  "/privacy",
  "/terms",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/dashboard",
  "/insights",
];

const config = defineConfig(({ mode }) => {
  // '' loads every variable, not only VITE_*: the proxy settings below are
  // server-only and must never reach the browser bundle.
  const env = loadEnv(mode, process.cwd(), "");
  const apiUrl = env.VITE_API_URL || "http://localhost:8787";
  const proxyTarget = env.API_PROXY_TARGET?.replace(/\/+$/, "");

  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      nitro({
        rollupConfig: { external: [/^@sentry\//] },
        // The function serves pages and proxies /api to Render. 60 s covers a
        // Render cold start.
        vercel: { functions: { regions: ["fra1"], maxDuration: 60 } },
        routeRules: {
          "/**": { headers: securityHeaders(apiUrl) },
          ...Object.fromEntries(
            CDN_CACHED_PAGES.map((page) => [
              page,
              {
                headers: {
                  // Vercel's CDN cache is per deployment, so a new deploy
                  // never serves HTML pointing at old assets.
                  "Vercel-CDN-Cache-Control":
                    "max-age=3600, stale-while-revalidate=86400",
                },
              },
            ]),
          ),
          "/assets/**": {
            headers: {
              "Vercel-CDN-Cache-Control": "max-age=31536000, immutable",
            },
          },
          // With API_PROXY_TARGET set (and VITE_API_URL=/api), the browser
          // talks only to this site and the session cookie is first-party,
          // which Safari and Brave require. The secret header lets the API
          // trust the client IP that Vercel puts in X-Real-IP. Passing
          // headers also makes Nitro proxy inside the function instead of a
          // plain Vercel rewrite, which couldn't add it.
          ...(proxyTarget
            ? {
                "/api/**": {
                  proxy: {
                    to: `${proxyTarget}/**`,
                    headers: { "x-proxy-secret": env.API_PROXY_SECRET ?? "" },
                  },
                },
              }
            : {}),
        },
      }),
      tailwindcss(),
      tanstackStart(),
      viteReact(),
    ],
  };
});

export default config;
