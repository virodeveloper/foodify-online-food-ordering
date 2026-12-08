import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { createErrorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createApiRouter } from "./routes/index.js";

/**
 * Builds the Express application from an already-wired container.
 * It does not open a port or a database connection, so the same app object is
 * used by server.js in production and by supertest in the integration tests.
 */
export function createApp(container, { isDatabaseReady = () => true, logger = console } = {}) {
  const { config, controllers, authenticate } = container;
  const app = express();

  // Behind nginx / a load balancer the client IP arrives in X-Forwarded-For.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  if (config.corsOrigins.length > 0) {
    app.use(cors({ origin: config.corsOrigins, credentials: true }));
  }
  app.use(express.json({ limit: "100kb" }));

  // The service keeps no session state in memory (JWT + database), so any
  // number of copies can run behind a load balancer.
  const health = (_req, res) => {
    const databaseUp = isDatabaseReady();
    res.status(databaseUp ? 200 : 503).json({
      status: databaseUp ? "ok" : "degraded",
      service: "foodify-api",
      database: databaseUp ? "up" : "down",
      uptimeSeconds: Math.round(process.uptime()),
    });
  };
  app.get("/api/health", health);
  app.get("/", (_req, res) => res.status(200).json({ message: "Foodify API is running" }));

  const authLimiter = config.rateLimitEnabled
    ? rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 100,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: {
          success: false,
          code: "TOO_MANY_REQUESTS",
          message: "Too many attempts, please try again later",
        },
      })
    : null;

  app.use("/api", createApiRouter({ controllers, authenticate, authLimiter }));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));

  return app;
}
