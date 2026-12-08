import { createApp } from "./src/app.js";
import { connectDB, disconnectDB, isDatabaseConnected } from "./src/config/db.js";
import { loadConfig } from "./src/config/env.js";
import { buildContainer } from "./src/container.js";
import { createMongoRepositories } from "./src/repositories/mongo/index.js";
import { seedDatabase } from "./src/seed/seeder.js";

/**
 * Process entry point: load config, connect infrastructure, wire the
 * application, start listening. Everything testable lives in src/.
 */
async function main() {
  const config = loadConfig();

  await connectDB(config.mongoUri);
  console.log("Database connected");

  const container = buildContainer({ config, repositories: createMongoRepositories() });

  if (config.seedOnStart) {
    await seedDatabase(container);
  }

  const app = createApp(container, { isDatabaseReady: isDatabaseConnected });
  const server = app.listen(config.port, () => {
    console.log(`Foodify API listening on port ${config.port} (${config.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((error) => {
  console.error("Failed to start Foodify API:", error);
  process.exit(1);
});
