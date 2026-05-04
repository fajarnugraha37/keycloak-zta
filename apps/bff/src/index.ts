import { Hono } from "hono";
import { cors } from "hono/cors";
import { config } from "./config";
import { logger } from "./lib/logger";
import { traceIdMiddleware } from "./middlewares/auth";
import { authRouter } from "./routes/authRoutes";
import { ok } from "./lib/response";

// ---------------------------------------------------------------------------
// App & Middlewares
// ---------------------------------------------------------------------------
const app = new Hono<{ Variables: { trace_id: string } }>();

// Inject Trace ID
app.use("*", traceIdMiddleware);

// CORS
app.use("*", cors({ origin: config.FRONTEND_URL, credentials: true }));

// ---------------------------------------------------------------------------
// Root & Health
// ---------------------------------------------------------------------------
app.get("/health", (c) => ok(c, { status: "ok" }));

// ---------------------------------------------------------------------------
// Modular Routes
// ---------------------------------------------------------------------------
app.route("/auth", authRouter);

// ---------------------------------------------------------------------------
// Server Start
// ---------------------------------------------------------------------------
Bun.serve({
  port: config.BFF_PORT,
  hostname: config.BFF_HOST,
  fetch: app.fetch,
});
logger.info(`BFF listening on http://${config.BFF_HOST}:${config.BFF_PORT}`);