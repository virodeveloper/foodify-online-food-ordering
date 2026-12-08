import { describe, expect, it } from "vitest";
import { createInMemoryRepositories } from "../../src/repositories/memory/inMemoryRepositories.js";
import { FoodRepository } from "../../src/repositories/ports.js";
import { describeRepositoryContract } from "../contract/repositoryContracts.js";

describeRepositoryContract("in-memory", () => createInMemoryRepositories());

describe("repository ports", () => {
  it("an unimplemented port method fails loudly instead of silently", async () => {
    await expect(new FoodRepository().findAll()).rejects.toThrow("not implemented");
  });
});
