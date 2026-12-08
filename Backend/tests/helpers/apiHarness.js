import request from "supertest";
import { createApp } from "../../src/app.js";
import { buildContainer } from "../../src/container.js";
import { createMongoRepositories } from "../../src/repositories/mongo/index.js";
import { aFood, testConfig } from "./fixtures.js";

const quietLogger = { error: () => {}, info: () => {}, warn: () => {} };

/**
 * The real application (routes -> middleware -> controllers -> services ->
 * MongoDB repositories) driven over HTTP by supertest.
 */
export function createApiHarness(env = {}) {
  const container = buildContainer({
    config: testConfig(env),
    repositories: createMongoRepositories(),
  });
  const app = createApp(container, { logger: quietLogger });
  const api = request(app);

  const bearer = (token) => ({ Authorization: `Bearer ${token}` });

  return {
    api,
    container,
    bearer,

    async registerCustomer(overrides = {}) {
      const credentials = {
        name: "Ali Khan",
        email: "ali@example.com",
        password: "secret123",
        ...overrides,
      };
      const response = await api.post("/api/auth/register").send(credentials);
      return { ...response.body, credentials, headers: bearer(response.body.token) };
    },

    async loginAdmin() {
      const credentials = { email: "admin@foodify.test", password: "Admin@12345" };
      if (!(await container.repositories.users.findByEmail(credentials.email))) {
        await container.services.authService.register({
          name: "Admin",
          role: "admin",
          ...credentials,
        });
      }
      const response = await api.post("/api/auth/loginadmin").send(credentials);
      return { ...response.body, headers: bearer(response.body.token) };
    },

    async addFood(adminHeaders, overrides = {}) {
      const response = await api.post("/api/food/add").set(adminHeaders).send(aFood(overrides));
      return response.body.data;
    },
  };
}
