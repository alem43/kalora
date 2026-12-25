import {sql} from "drizzle-orm";
import {db} from "./index.js";

export async function ensureSchema() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS password_resets (
    token_hash text PRIMARY KEY NOT NULL,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
    created_at integer NOT NULL
  )`);
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS password_resets_user_id_idx ON password_resets (user_id)`,
  );
  const columns = await db.all<{name: string}>(sql`PRAGMA table_info(users)`);
  if (!columns.some((c) => c.name === "health_consent_at")) {
    await db.run(sql`ALTER TABLE users ADD COLUMN health_consent_at integer`);
  }
}
