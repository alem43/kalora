import { defineConfig, loadEnv } from "vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

function securityHeaders(apiUrl: string) {
  const api = apiUrl.startsWith("/") ? "" : new URL(apiUrl).origin;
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
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=()",
  };
}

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
  const env = loadEnv(mode, process.cwd(), "");
  const apiUrl = env.VITE_API_URL || "http://localhost:8787";
  const proxyTarget = env.API_PROXY_TARGET?.replace(/\/+$/, "");

  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      nitro({
        rollupConfig: { external: [/^@sentry\//] },
        vercel: { functions: { regions: ["fra1"], maxDuration: 60 } },
        routeRules: {
          "/**": { headers: securityHeaders(apiUrl) },
          ...Object.fromEntries(
            CDN_CACHED_PAGES.map((page) => [
              page,
              {
                headers: {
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
      tanstackStart({ server: { build: { inlineCss: true } } }),
      viteReact(),
    ],
  };
});

export default config;
