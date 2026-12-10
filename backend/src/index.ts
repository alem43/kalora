import {serve} from "@hono/node-server";
import {Hono} from "hono";
import {cors} from "hono/cors";
import {bodyLimit} from "hono/body-limit";
import {z} from "zod";
import foodRoute from "./routes/food.js";
import authRoute from "./routes/auth-route.js";
import {csrfProtection} from "./middleware/csrf.js";
import {AppError} from "./middleware/errorHandler.js";
import type {Variables} from "./types/hono.js";
import {ensureSchema} from "./db/ensure.js";

const app = new Hono<{
  Variables: Variables;
}>();

const API_PORT = Number(process.env.PORT || process.env.API_PORT || 8787);
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(
  "*",
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  }),
);
app.use("*", csrfProtection([FRONTEND_URL]));
// Every response is per-user JSON or trivial text; none may be cached.
app.use("*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
  c.header("X-Content-Type-Options", "nosniff");
});
// The largest real request (registration) is well under 1 KB.
app.use(
  "*",
  bodyLimit({
    maxSize: 64 * 1024,
    onError: (c) =>
      c.json({error: "Request too large", code: "PAYLOAD_TOO_LARGE"}, 413),
  }),
);

app.get("/", (c) => c.text("Hello Hono!"));
app.get("/health", (c) => c.text("ok"));

app.route("/food", foodRoute);
app.route("/auth", authRoute);

app.onError((err, c) => {
  console.error("Error:", err);

  let status = 500;
  let body: any = {error: "Internal server error", code: "INTERNAL_ERROR"};

  if (err instanceof AppError) {
    status = err.status;
    body = {error: err.message, code: err.code};
  } else if (err instanceof SyntaxError) {
    status = 400;
    body = {error: "Invalid JSON body", code: "INVALID_JSON"};
  } else if (err instanceof z.ZodError) {
    status = 400;
    body = {
      error: "Validation failed",
      code: "VALIDATION_ERROR",
      details: err.issues.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      })),
    };
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...(err instanceof AppError ? err.headers : undefined),
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": FRONTEND_URL,
      "Access-Control-Allow-Credentials": "true",
    },
  });
});

ensureSchema().catch((err) => console.error("Schema check failed:", err));

serve(
  {
    fetch: app.fetch,
    port: API_PORT,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);

export default app;
