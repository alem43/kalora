import type {Context} from "hono";
import {getConnInfo} from "@hono/node-server/conninfo";
import {AppError} from "./errorHandler.js";

type Window = {count: number; resetAt: number};

/**
 * Fixed-window counters kept in memory. Kalora runs as a single instance, so
 * there is no shared store to keep in sync; a restart simply resets them.
 */
export class RateLimiter {
  private windows = new Map<string, Window>();

  constructor(
    private limit: number,
    private windowMs: number,
  ) {
    setInterval(() => this.prune(), windowMs).unref();
  }

  /** Throws 429 while `key` is over its limit. */
  check(key: string) {
    const window = this.windows.get(key);
    if (window && window.resetAt > Date.now() && window.count >= this.limit) {
      const retryAfter = Math.ceil((window.resetAt - Date.now()) / 1000);
      throw new AppError(
        429,
        "Too many attempts. Try again later.",
        "RATE_LIMITED",
        {"Retry-After": String(retryAfter)},
      );
    }
  }

  hit(key: string) {
    const now = Date.now();
    const window = this.windows.get(key);
    if (!window || window.resetAt <= now) {
      this.windows.set(key, {count: 1, resetAt: now + this.windowMs});
    } else {
      window.count++;
    }
  }

  reset(key: string) {
    this.windows.delete(key);
  }

  private prune() {
    const now = Date.now();
    for (const [key, window] of this.windows) {
      if (window.resetAt <= now) this.windows.delete(key);
    }
  }
}

/**
 * The visitor's IP address. Requests reach Render through Cloudflare, which
 * sets CF-Connecting-IP and overwrites any value the client sent.
 * X-Forwarded-For is not read: Render's proxy appends to whatever the client
 * sent, so its first entry could be anything and would bypass the limits.
 */
export function clientIp(c: Context) {
  return (
    c.req.header("CF-Connecting-IP") ??
    getConnInfo(c).remote.address ??
    "unknown"
  );
}
