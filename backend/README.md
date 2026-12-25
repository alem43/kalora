# Kalora API

Hono on Node, Drizzle with Turso (libSQL).

```
pnpm install
pnpm dev       # http://localhost:8787
pnpm test      # food data and search checks
pnpm build
```

Environment: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `FRONTEND_URL`,
`GOOGLE_CLIENT_ID` (Google client ID, required for Google sign-in; the old name `VITE_CLIENT_ID` still works) and,
optionally, `USDA_API_KEY` (only used when the local food index has no match).

Password reset emails use [Resend](https://resend.com): `RESEND_API_KEY` and
`EMAIL_FROM` (for example `Kalora <no-reply@your-domain.com>`). Without a
verified domain, Resend's shared sender `onboarding@resend.dev` only delivers to
the Resend account's own address. Without `RESEND_API_KEY`, reset requests are
accepted but no email is sent. The `password_resets` table is created on
startup if it's missing (same SQL as `drizzle/0009_*.sql`).

## Deploying behind the frontend's /api proxy

Safari and Brave block the cross-site session cookie, so in production the
frontend proxies `/api/*` to this server (see `frontend/vite.config.ts`).

- Vercel (frontend): `VITE_API_URL=/api`,
  `API_PROXY_TARGET=https://<this-service>.onrender.com`,
  `API_PROXY_SECRET=<random string>`
- Render (this API): `PROXY_SECRET=<the same string>`

With `PROXY_SECRET` set, the session cookie is `SameSite=Lax` and rate limits
use Vercel's `X-Real-IP`, trusted only on requests that carry the secret.
Deploy the frontend first, then add `PROXY_SECRET` here.

## Food data

Search runs on `src/data/usda-foods.json`, built from USDA FoodData Central's
public downloads: Foundation, SR Legacy and FNDDS. Values are per 100 g.

### Updating to a new USDA release

USDA publishes Foundation Foods about twice a year and FNDDS every two years;
SR Legacy is final (2018) and doesn't change.

1. Download from https://fdc.nal.usda.gov/download-datasets: Foundation as
   **JSON** (its CSV download leaves out the main tables), SR Legacy and FNDDS
   ("Survey") as CSV. Unzip them.
2. Rebuild the index:

   ```
   node scripts/build-usda-index.mjs \
     --sr <SR Legacy folder> --fndds <FNDDS folder> --foundation <Foundation .json>
   ```

   It prints how many foods it kept per dataset and how many it left out for
   missing energy or macronutrients.
3. Run `pnpm test`. The tests check known values (raw chicken breast
   112 kcal per 100 g), unknown fiber staying unknown, generic foods ranking
   above brands, and brand searches still finding the brand. A failure means
   USDA changed something the build or ranking depends on: fix that before
   committing.
4. Commit the new `usda-foods.json` and deploy. Logged meals keep the values
   they were logged with; only new searches use the new data.

## Database migrations

Migrations live in `drizzle/`. Before applying one to production, rehearse it
on a local copy:

```
node scripts/check-migration.mjs --from-env    # read-only copy of production
```

Then apply with `pnpm drizzle-kit migrate`, or for migration 0008 on a
database without a `__drizzle_migrations` table,
`node scripts/apply-migration-0008.mjs --confirm`. Take a backup first.

Migration 0010 (`users.health_consent_at`) is also applied by `ensureSchema()`
when the server starts, so it needs no manual step; don't run it by hand on a
database where the column already exists.
