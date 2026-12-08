import { afterAll, beforeAll } from "vitest";
import { createMongoRepositories } from "../../src/repositories/mongo/index.js";
import { describeRepositoryContract } from "../contract/repositoryContracts.js";
import { startTestDatabase } from "../helpers/testDatabase.js";

let database;

beforeAll(async () => {
  database = await startTestDatabase();
});

afterAll(async () => {
  await database.stop();
});

// Exactly the same contract the in-memory repositories pass in tests/unit.
describeRepositoryContract("MongoDB", async () => {
  await database.clear();
  return createMongoRepositories();
});
