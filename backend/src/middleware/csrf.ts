import type {MiddlewareHandler} from "hono";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const JSON_TYPE = /^application\/(?:[\w.+-]+\+)?json\s*(?:;|$)/i;

/**
 * Rejects state-changing requests that a browser sends on behalf of another
 * site.
 *
 * The frontend and the API are on different sites, so the session cookie has
 * to be SameSite=None and is attached to every request to the API, including
 * form posts, `<a ping>` beacons and no-cors fetches started by any other page.
 *
 * Browsers set Origin on cross-origin POST, PATCH and DELETE requests and
 * Sec-Fetch-Site on all requests, and pages cannot override either. A request
 * with neither did not come from a browser acting for a signed-in user.
 *
 * Bodies may only be declared as JSON. application/json is not a CORS-safelisted
 * content type, so another site cannot send it without a preflight, which the
 * CORS policy refuses. Handlers parse bodies with c.req.json(), which ignores
 * Content-Type, so without this a text/plain form could carry a JSON payload.
 */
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
