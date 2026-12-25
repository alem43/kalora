import type {Context, Next} from "hono";
import {eq} from "drizzle-orm";
import {db} from "../db/index.js";
import {users} from "../db/schema.js";
import type {Variables} from "../types/hono.js";

export async function requireHealthConsent(
  c: Context<{Variables: Variables}>,
  next: Next,
) {
  if (c.req.method === "DELETE") return next();
  const user = await db
    .select({healthConsentAt: users.healthConsentAt})
    .from(users)
    .where(eq(users.id, c.get("userId")))
    .get();
  if (!user?.healthConsentAt) {
    return c.json(
      {error: "Health data consent is required", code: "CONSENT_REQUIRED"},
      403,
    );
  }
  await next();
}
