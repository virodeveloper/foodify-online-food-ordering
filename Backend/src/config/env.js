import "dotenv/config";

/**
 * Central configuration (12-factor style).
 *
 * Every setting the application needs is read from the environment in this one
 * place and handed to the rest of the code as a frozen object. No other module
 * reads `process.env`, so configuration has a single source of truth and the
 * same build can run on a laptop, in a test and on AWS.
 */

const DEV_JWT_SECRET = "dev-only-secret-do-not-use-in-production";

const toNumber = (value, fallback) => {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid numeric configuration value: ${value}`);
  }
  return parsed;
};

const toList = (value) =>
  (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || "development";
  const isProduction = nodeEnv === "production";

  if (isProduction && !env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be set in production");
  }

  return Object.freeze({
    nodeEnv,
    isProduction,
    isTest: nodeEnv === "test",
    port: toNumber(env.PORT, 4000),
    mongoUri: env.DB_URI || "mongodb://127.0.0.1:27017/foodify",
    jwtSecret: env.JWT_SECRET || DEV_JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN || "7d",
    bcryptRounds: toNumber(env.BCRYPT_ROUNDS, 10),
    // Empty list = same-origin deployment behind the reverse proxy (no CORS needed).
    corsOrigins: toList(env.CORS_ORIGINS),
    rateLimitEnabled: env.RATE_LIMIT_ENABLED
      ? env.RATE_LIMIT_ENABLED === "true"
      : isProduction,
    deliveryFee: toNumber(env.DELIVERY_FEE, 150),
    minOrderAmount: toNumber(env.MIN_ORDER_AMOUNT, 300),
    seedOnStart: env.SEED_ON_START === "true",
    admin: Object.freeze({
      name: env.ADMIN_NAME || "Foodify Admin",
      email: env.ADMIN_EMAIL || "",
      password: env.ADMIN_PASSWORD || "",
    }),
  });
}
