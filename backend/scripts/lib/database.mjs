import "dotenv/config";
import {createClient} from "@libsql/client";

/** The database named by DATABASE_URL and DATABASE_AUTH_TOKEN (backend/.env or the shell). */
export function connectFromEnv() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set (backend/.env or the shell).");
    process.exit(1);
  }
  // Printed so a run against the wrong database is noticed; the token never is.
  console.log(`database: ${new URL(url).host || url}`);
  return createClient({url, authToken: process.env.DATABASE_AUTH_TOKEN});
}

/**
 * Copies every table, index and AUTOINCREMENT counter from `remote` into the
 * empty `local` database. Only SELECTs run against `remote`.
 */
export async function copyDatabase(remote, local) {
  await local.execute("PRAGMA foreign_keys = OFF");
  const objects = (
    await remote.execute(
      "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type = 'index'",
    )
  ).rows;
  const counts = {};
  for (const {type, name, sql} of objects) {
    await local.execute(sql);
    if (type !== "table") continue;
    const {rows, columns} = await remote.execute(`SELECT * FROM "${name}"`);
    const insert = `INSERT INTO "${name}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
    if (rows.length) {
      await local.batch(rows.map((row) => ({sql: insert, args: columns.map((c) => row[c])})), "write");
    }
    counts[name] = rows.length;
  }
  const sequence = (await remote.execute("SELECT name, seq FROM sqlite_sequence").catch(() => ({rows: []}))).rows;
  for (const {name, seq} of sequence) {
    await local.execute({sql: "DELETE FROM sqlite_sequence WHERE name = ?", args: [name]});
    await local.execute({sql: "INSERT INTO sqlite_sequence (name, seq) VALUES (?, CAST(? AS INTEGER))", args: [name, seq]});
  }
  await local.execute("PRAGMA foreign_keys = ON");
  return counts;
}
