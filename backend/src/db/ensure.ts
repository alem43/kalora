import {sql} from "drizzle-orm";
import {db} from "./index.js";

/**
 * Creates tables added after the production database was set up, so a deploy
 * works without a manual migration step. Matches drizzle/0009_*.sql.
 */
export async function ensureSchema() {
  await db.run(sql`CREATE TABLE IF NOT EXISTS password_resets (
    token_hash text PRIMARY KEY NOT NULL,
    user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
    created_at integer NOT NULL
  )`);
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS password_resets_user_id_idx ON password_resets (user_id)`,
  );
}
