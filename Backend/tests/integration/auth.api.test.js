import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import userModel from "../../src/models/userModel.js";
import { createApiHarness } from "../helpers/apiHarness.js";
import { startTestDatabase } from "../helpers/testDatabase.js";

describe("Auth API", () => {
  let database;
  let harness;

  beforeAll(async () => {
    database = await startTestDatabase();
    harness = createApiHarness();
  });
  beforeEach(() => database.clear());
  afterAll(() => database.stop());

  it("GET /api/health reports the service as up", async () => {
    const response = await harness.api.get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: "ok", service: "foodify-api", database: "up" });
  });

  it("POST /api/auth/register creates an account and returns a token", async () => {
    const response = await harness.api
      .post("/api/auth/register")
      .send({ name: "Ali Khan", email: "Ali@Example.com", password: "secret123" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      token: expect.any(String),
      user: { name: "Ali Khan", email: "ali@example.com", role: "user" },
    });
  });

  it("stores a bcrypt hash, never the plain password", async () => {
    await harness.registerCustomer();
    const stored = await userModel.findOne({ email: "ali@example.com" }).lean();
    expect(stored.password).not.toBe("secret123");
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  it("ignores a role sent by the client (no self-promotion to admin)", async () => {
    const response = await harness.api
      .post("/api/auth/register")
      .send({ name: "Mallory", email: "mallory@example.com", password: "secret123", role: "admin" });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("user");
  });

  it("validates registration input", async () => {
    const badEmail = await harness.api
      .post("/api/auth/register")
      .send({ name: "Ali", email: "not-an-email", password: "secret123" });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body).toMatchObject({ success: false, code: "VALIDATION_ERROR" });

    const shortPassword = await harness.api
      .post("/api/auth/register")
      .send({ name: "Ali", email: "ali@example.com", password: "short" });
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.body.message).toContain("at least 8 characters");
  });

  it("rejects a second account with the same email (409)", async () => {
    await harness.registerCustomer();
    const response = await harness.api
      .post("/api/auth/register")
      .send({ name: "Copy", email: "ali@example.com", password: "secret123" });
    expect(response.status).toBe(409);
  });

  it("POST /api/auth/login accepts correct credentials and rejects wrong ones", async () => {
    await harness.registerCustomer();

    const ok = await harness.api
      .post("/api/auth/login")
      .send({ email: "ali@example.com", password: "secret123" });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toEqual(expect.any(String));

    const wrong = await harness.api
      .post("/api/auth/login")
      .send({ email: "ali@example.com", password: "wrong-password" });
    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toBe("Invalid email or password");
  });

  it("GET /api/auth/me needs a valid token", async () => {
    const customer = await harness.registerCustomer();

    const me = await harness.api.get("/api/auth/me").set(customer.headers);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe("ali@example.com");

    expect((await harness.api.get("/api/auth/me")).status).toBe(401);
    expect(
      (await harness.api.get("/api/auth/me").set({ Authorization: "Bearer forged.token.here" })).status
    ).toBe(401);
  });

  it("POST /api/auth/loginadmin refuses customers and admits admins", async () => {
    const customer = await harness.registerCustomer();
    const refused = await harness.api.post("/api/auth/loginadmin").send({
      email: customer.credentials.email,
      password: customer.credentials.password,
    });
    expect(refused.status).toBe(403);

    const admin = await harness.loginAdmin();
    expect(admin.success).toBe(true);
    expect(admin.user.role).toBe("admin");
  });

  it("answers unknown routes and malformed JSON with JSON errors", async () => {
    const missing = await harness.api.get("/api/nope");
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);

    const malformed = await harness.api
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');
    expect(malformed.status).toBe(400);
  });

  it("sends security headers and hides the framework", async () => {
    const response = await harness.api.get("/api/health");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("rate-limits repeated login attempts when enabled", async () => {
    const limited = createApiHarness({ RATE_LIMIT_ENABLED: "true" });
    let last;
    for (let attempt = 0; attempt < 101; attempt += 1) {
      last = await limited.api.post("/api/auth/login").send({ email: "x@example.com", password: "nope-nope" });
    }
    expect(last.status).toBe(429);
    expect(last.body.code).toBe("TOO_MANY_REQUESTS");
  });
});
