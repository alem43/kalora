// Rehearses migration 0008 on a local copy of the production database, so it
// can be checked before it touches Turso. Nothing is written to Turso.
//
//   turso db shell <database> .dump > kalora-backup.sql
//   node scripts/check-migration.mjs kalora-backup.sql
//
// Without the Turso CLI, copy the database with read-only queries instead,
// using DATABASE_URL and DATABASE_AUTH_TOKEN from backend/.env or the shell:
//
//   node scripts/check-migration.mjs --from-env
//
// Exits non-zero if any check fails.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {createClient} from "@libsql/client";
import {connectFromEnv, copyDatabase} from "./lib/database.mjs";

const source = process.argv[2];
if (!source) {
  console.error("usage: node scripts/check-migration.mjs <dump.sql> | --from-env");
  process.exit(1);
}

const migration = fs
  .readFileSync(new URL("../drizzle/0008_oval_amazoness.sql", import.meta.url), "utf8")
  .split("--> statement-breakpoint")
  .map((s) => s.trim())
  .filter(Boolean);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kalora-migration-"));
const db = createClient({url: `file:${path.join(dir, "copy.db")}`});
const one = async (sql) => (await db.execute(sql)).rows[0];

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
};

try {
  // Dumps list tables alphabetically, so food_logs can arrive before users.
  await db.execute("PRAGMA foreign_keys = OFF");
  if (source === "--from-env") {
    const remote = connectFromEnv();
    await copyDatabase(remote, db).finally(() => remote.close());
  }
  else await db.executeMultiple(fs.readFileSync(source, "utf8"));
  await db.execute("PRAGMA foreign_keys = ON");

  const columns = async () =>
    Object.fromEntries(
      (await db.execute("PRAGMA table_info(food_logs)")).rows.map((c) => [c.name, c.notnull]),
    );
  const before = await columns();
  if (before.fiber === 0 && before.sugar === 0) {
    console.log("fiber and sugar are already nullable: migration 0008 has been applied");
    process.exit(0);
  }

  const migrations = await db
    .execute("SELECT count(*) AS n FROM __drizzle_migrations")
    .then((r) => Number(r.rows[0].n))
    .catch(() => null);
  console.log(
    migrations === null
      ? "no __drizzle_migrations table: apply with `node scripts/apply-migration-0008.mjs --confirm`"
      : `__drizzle_migrations has ${migrations} rows: apply with \`pnpm drizzle-kit migrate\``,
  );

  const summary = `SELECT count(*) AS n, coalesce(sum(id), 0) AS ids,
    coalesce(sum(calories), 0) AS kcal, coalesce(sum(fiber), 0) AS fiber,
    coalesce(sum(sugar), 0) AS sugar, count(DISTINCT user_id) AS users FROM food_logs`;
  const seq = async () =>
    Number((await one("SELECT seq FROM sqlite_sequence WHERE name = 'food_logs'"))?.seq ?? 0);
  const rowsBefore = await one(summary);
  const seqBefore = await seq();

  await db.batch(migration, "write");

  const rowsAfter = await one(summary);
  const after = await columns();
  check("same food log rows and values", JSON.stringify(rowsBefore) === JSON.stringify(rowsAfter), `${rowsAfter.n} rows`);
  check("fiber and sugar now accept NULL", after.fiber === 0 && after.sugar === 0);
  check("other columns still required", ["food_name", "calories", "user_id", "logged_at"].every((c) => after[c] === 1));
  check("id counter kept", (await seq()) >= seqBefore, `next id after ${seqBefore}`);
  check("user index rebuilt", Boolean(await one("SELECT 1 AS x FROM sqlite_master WHERE type = 'index' AND name = 'food_logs_user_id_idx'")));
  check("integrity check", (await one("PRAGMA integrity_check")).integrity_check === "ok");
  check("no orphaned food logs", (await db.execute("PRAGMA foreign_key_check(food_logs)")).rows.length === 0);
} catch (error) {
  failed++;
  console.log(`FAIL ${error.message}`);
} finally {
  db.close();
  fs.rmSync(dir, {recursive: true, force: true});
}

console.log(failed ? `${failed} check(s) failed: do not migrate production` : "all checks passed");
process.exit(failed ? 1 : 0);
