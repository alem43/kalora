import type {Context, Next} from "hono";
import {setCookie} from "hono/cookie";
import bcrypt from "bcryptjs";
import {createHash} from "node:crypto";
import {and, eq, lt, sql} from "drizzle-orm";
import {db} from "../db/index.js";
import {sessions, users} from "../db/schema.js";

/**
 * With PROXY_SECRET set, the frontend proxies /api to this server, so the
 * cookie belongs to the frontend's own site and SameSite=Lax works in every
 * browser. Without it the frontend calls this server cross-site, which needs
 * SameSite=None (and is blocked by Safari and Brave).
 */
export const SESSION_COOKIE_BASE = {
  path: "/",
  secure: true,
  sameSite: process.env.PROXY_SECRET ? ("Lax" as const) : ("None" as const),
};

const COOKIE_CONFIG = {
  httpOnly: true,
  sameSite: SESSION_COOKIE_BASE.sameSite,
  secure: true,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

export async function createSession(c: Context, userId: string) {
  await db
    .delete(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        lt(sessions.createdAt, Date.now() - COOKIE_CONFIG.maxAge * 1000),
      ),
    );
  const sessionToken = crypto.randomUUID();
  await db.insert(sessions).values({
    token: hashToken(sessionToken),
    userId,
    createdAt: Date.now(),
  });
  setCookie(c, "session", sessionToken, COOKIE_CONFIG);
  return sessionToken;
}

/**
 * Sessions are stored by the SHA-256 of their token, so a copy of the
 * database is not a set of working session cookies. The token is random
 * (122 bits), so a fast unsalted hash is enough.
 */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Signs the account out everywhere. */
export async function revokeSessions(userId: string) {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

/**
 * Finds the account for an email address, ignoring case. Accounts created
 * before emails were normalised may be stored with capitals; an exact match
 * wins if several accounts differ only in case.
 */
export async function findUserByEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  const matches = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${normalized}`)
    .all();
  return matches.find((user) => user.email === normalized) ?? matches[0];
}

/** A unique username for a Google sign-up, derived from the email address. */
export async function uniqueUserName(email: string) {
  const base =
    email
      .split("@")[0]
      .replace(/[^a-zA-Z0-9_]/g, "_")
      .slice(0, 15)
      .padEnd(3, "_") || "user";
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate =
      attempt === 0 ? base : `${base}_${Math.floor(Math.random() * 10000)}`;
    const taken = await db
      .select({id: users.id})
      .from(users)
      .where(eq(users.userName, candidate))
      .get();
    if (!taken) return candidate;
  }
  return `user_${crypto.randomUUID().slice(0, 8)}`;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}
