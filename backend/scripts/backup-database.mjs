// Saves a complete copy of the database to a local SQLite file, using only
// read queries, and checks that every table arrived whole.
//
//   node scripts/backup-database.mjs ../kalora-backup.db
//
// Reads DATABASE_URL and DATABASE_AUTH_TOKEN from backend/.env or the shell.
// The file holds your users' data: keep it out of the repository.

import fs from "node:fs";
import path from "node:path";
import {createClient} from "@libsql/client";
import {connectFromEnv, copyDatabase} from "./lib/database.mjs";

const target = process.argv[2];
if (!target) {
  console.error("usage: node scripts/backup-database.mjs <file.db>");
  process.exit(1);
}
const file = path.resolve(target);
if (fs.existsSync(file)) {
  console.error(`${file} already exists; choose a new file name.`);
  process.exit(1);
}

const remote = connectFromEnv();
const local = createClient({url: `file:${file}`});
let ok = true;
try {
  const counts = await copyDatabase(remote, local);
  for (const [table, expected] of Object.entries(counts)) {
    const actual = Number((await local.execute(`SELECT count(*) AS n FROM "${table}"`)).rows[0].n);
    const live = Number((await remote.execute(`SELECT count(*) AS n FROM "${table}"`)).rows[0].n);
    const same = actual === expected && actual === live;
    if (!same) ok = false;
    console.log(`${same ? "ok  " : "FAIL"} ${table}: ${actual} rows${same ? "" : ` (database has ${live})`}`);
  }
  const integrity = (await local.execute("PRAGMA integrity_check")).rows[0].integrity_check;
  if (integrity !== "ok") ok = false;
  console.log(`${integrity === "ok" ? "ok  " : "FAIL"} integrity check of the copy`);
} catch (error) {
  ok = false;
  console.log(`FAIL ${error.message}`);
} finally {
  remote.close();
  local.close();
}
console.log(ok ? `backup saved: ${file}` : "backup incomplete: do not migrate");
process.exit(ok ? 0 : 1);
