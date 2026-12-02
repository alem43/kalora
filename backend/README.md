# Kalora API

Hono on Node, Drizzle with Turso (libSQL).

```
pnpm install
pnpm dev       # http://localhost:8787
pnpm test      # food data and search checks
pnpm build
```

Environment: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `FRONTEND_URL`,
`VITE_CLIENT_ID` (Google client ID, required for Google sign-in) and,
optionally, `USDA_API_KEY` (only used when the local food index has no match).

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
