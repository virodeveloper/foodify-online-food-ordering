import { connectDB, disconnectDB } from "../src/config/db.js";
import { loadConfig } from "../src/config/env.js";
import { buildContainer } from "../src/container.js";
import { createMongoRepositories } from "../src/repositories/mongo/index.js";
import { seedDatabase } from "../src/seed/seeder.js";

// Usage: npm run seed   (reads DB_URI, ADMIN_EMAIL and ADMIN_PASSWORD from .env)
const config = loadConfig();
await connectDB(config.mongoUri);
const container = buildContainer({ config, repositories: createMongoRepositories() });
await seedDatabase(container);
await disconnectDB();
