import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

/**
 * Starts a real MongoDB server in memory for integration tests, so the
 * repositories, schemas and indexes are exercised exactly as in production.
 */
export async function startTestDatabase() {
  const server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri(), { dbName: "foodify-test" });
  await mongoose.connection.syncIndexes?.();

  return {
    async clear() {
      const collections = await mongoose.connection.db.collections();
      await Promise.all(collections.map((collection) => collection.deleteMany({})));
    },
    async stop() {
      await mongoose.disconnect();
      await server.stop();
    },
  };
}
