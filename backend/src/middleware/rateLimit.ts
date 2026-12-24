import type {Context} from "hono";
import {getConnInfo} from "@hono/node-server/conninfo";
import {timingSafeEqual} from "node:crypto";
import {AppError} from "./errorHandler.js";

type Window = {count: number; resetAt: number};

export class RateLimiter {
  private windows = new Map<string, Window>();

  constructor(
    private limit: number,
    private windowMs: number,
  ) {
    setInterval(() => this.prune(), windowMs).unref();
  }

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

  blocked(key: string) {
    const window = this.windows.get(key);
    return !!window && window.resetAt > Date.now() && window.count >= this.limit;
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

function fromTrustedProxy(c: Context) {
  const secret = process.env.PROXY_SECRET;
  const sent = c.req.header("X-Proxy-Secret");
  if (!secret || !sent) return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function clientIp(c: Context) {
  if (fromTrustedProxy(c)) {
    const real = c.req.header("X-Real-IP");
    if (real) return real.trim();
  }
  return (
    c.req.header("CF-Connecting-IP") ??
    getConnInfo(c).remote.address ??
    "unknown"
  );
}
