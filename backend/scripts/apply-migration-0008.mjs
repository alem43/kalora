import fs from "node:fs";
import {connectFromEnv} from "./lib/database.mjs";

if (!process.argv.includes("--confirm")) {
  console.error("Rehearse with check-migration.mjs, take a backup, then rerun with --confirm.");
  process.exit(1);
}

const statements = fs
  .readFileSync(new URL("../drizzle/0008_oval_amazoness.sql", import.meta.url), "utf8")
  .split("--> statement-breakpoint")
  .map((s) => s.trim())
  .filter(Boolean);

const db = connectFromEnv();

const notNull = async () =>
  Object.fromEntries(
    (await db.execute("PRAGMA table_info(food_logs)")).rows.map((c) => [c.name, c.notnull]),
  );
const count = async () => Number((await db.execute("SELECT count(*) AS n FROM food_logs")).rows[0].n);

try {
  const tracked = await db
    .execute("SELECT 1 FROM __drizzle_migrations LIMIT 1")
    .then(() => true)
    .catch(() => false);
  if (tracked) {
    console.error("This database records migrations: run `pnpm drizzle-kit migrate` instead.");
    process.exit(1);
  }
  const before = await notNull();
  if (before.fiber === 0 && before.sugar === 0) {
    console.log("Already applied: fiber and sugar are nullable. Nothing changed.");
    process.exit(0);
  }

  const rows = await count();
  await db.migrate(statements);

  const after = await notNull();
  const rowsAfter = await count();
  const ok = after.fiber === 0 && after.sugar === 0 && rowsAfter === rows;
  console.log(
    ok
      ? `Applied. ${rowsAfter} food log rows kept; fiber and sugar now accept NULL.`
      : `Check the database: rows ${rows} -> ${rowsAfter}, fiber notnull ${after.fiber}, sugar notnull ${after.sugar}.`,
  );
  process.exit(ok ? 0 : 1);
} finally {
  db.close();
}
