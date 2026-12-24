import type {MiddlewareHandler} from "hono";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const JSON_TYPE = /^application\/(?:[\w.+-]+\+)?json\s*(?:;|$)/i;

export function csrfProtection(allowedOrigins: string[]): MiddlewareHandler {
  const allowed = new Set(allowedOrigins.map((origin) => new URL(origin).origin));

  return async (c, next) => {
    if (!UNSAFE_METHODS.has(c.req.method)) return next();

    const origin = c.req.header("Origin");
    const fetchSite = c.req.header("Sec-Fetch-Site");
    const trusted =
      origin !== undefined
        ? allowed.has(origin)
        : fetchSite === undefined ||
          fetchSite === "same-origin" ||
          fetchSite === "none";
    if (!trusted) {
      return c.json({error: "Forbidden", code: "CSRF_REJECTED"}, 403);
    }

    const contentType = c.req.header("Content-Type");
    const declaresOtherType =
      contentType !== undefined && !JSON_TYPE.test(contentType);
    const untypedBody =
      contentType === undefined &&
      (Number(c.req.header("Content-Length") ?? 0) > 0 ||
        c.req.header("Transfer-Encoding") !== undefined);
    if (declaresOtherType || untypedBody) {
      return c.json(
        {error: "Unsupported Media Type", code: "UNSUPPORTED_MEDIA_TYPE"},
        415,
      );
    }

    return next();
  };
}
