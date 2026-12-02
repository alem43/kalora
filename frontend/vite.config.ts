import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

function securityHeaders(apiUrl: string) {
  const api = new URL(apiUrl).origin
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
    'frame-src https://accounts.google.com/gsi/',
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')

  return {
    'Content-Security-Policy-Report-Only': csp,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // Google sign-in opens a popup that must be able to message this window.
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Permissions-Policy':
      'camera=(), microphone=(), geolocation=(), payment=()',
  }
}

const config = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      nitro({
        rollupConfig: { external: [/^@sentry\//] },
        // Server rendering makes no API calls, so the function only needs to be
        // close to visitors, most of whom are in Europe.
        vercel: { functions: { regions: ['fra1'] } },
        routeRules: {
          '/**': {
            headers: {
              ...securityHeaders(env.VITE_API_URL || 'http://localhost:8787'),
              // Server-rendered HTML is identical for every visitor: auth and
              // data are fetched in the browser. Vercel's CDN may therefore
              // serve it from the edge; its cache is per deployment, so a new
              // deploy never serves HTML pointing at old assets. Remove this
              // if a route ever renders user-specific data on the server.
              'Vercel-CDN-Cache-Control':
                'max-age=3600, stale-while-revalidate=86400',
            },
          },
          '/assets/**': {
            headers: {
              'Vercel-CDN-Cache-Control': 'max-age=31536000, immutable',
            },
          },
        },
      }),
      tailwindcss(),
      tanstackStart(),
      viteReact(),
    ],
  }
})

export default config
