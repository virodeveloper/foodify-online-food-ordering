import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { loadConfig } from "../../src/config/env.js";
import { asyncHandler } from "../../src/core/asyncHandler.js";
import { ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from "../../src/core/errors.js";
import { OrderStatus } from "../../src/core/orderStatus.js";
import { authorize, createAuthenticate } from "../../src/middleware/authenticate.js";
import { createErrorHandler } from "../../src/middleware/errorHandler.js";
import { validate } from "../../src/middleware/validate.js";
import { seedDatabase } from "../../src/seed/seeder.js";
import { aFood, anAddress, buildTestContainer } from "../helpers/fixtures.js";

const fakeResponse = () => {
  const res = { statusCode: null, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
};

describe("authenticate middleware", () => {
  const verifier = { verify: (token) => {
    if (token !== "good") throw new UnauthorizedError("Invalid or expired token");
    return { id: "u1", role: "user" };
  } };
  const authenticate = createAuthenticate(verifier);

  it("attaches the verified identity to req.user", () => {
    const req = { headers: { authorization: "Bearer good" } };
    const next = vi.fn();
    authenticate(req, {}, next);
    expect(req.user).toEqual({ id: "u1", role: "user" });
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects a missing header, a wrong scheme and a bad token", () => {
    for (const headers of [{}, { authorization: "Basic abc" }, { authorization: "Bearer bad" }]) {
      const next = vi.fn();
      authenticate({ headers }, {}, next);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    }
  });
});

describe("authorize middleware", () => {
  it("lets a matching role through", () => {
    const next = vi.fn();
    authorize("admin")({ user: { role: "admin" } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  it("blocks other roles with 403 and anonymous callers with 401", () => {
    const forbidden = vi.fn();
    authorize("admin")({ user: { role: "user" } }, {}, forbidden);
    expect(forbidden.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

    const anonymous = vi.fn();
    authorize("admin")({}, {}, anonymous);
    expect(anonymous.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });
});

describe("validate middleware", () => {
  const schema = z.object({ name: z.string().trim().min(1), qty: z.coerce.number().int().min(1) });

  it("replaces the body with the parsed value and strips unknown fields", () => {
    const req = { body: { name: "  Burger ", qty: "2", role: "admin" } };
    const next = vi.fn();
    validate(schema)(req, {}, next);
    expect(req.body).toEqual({ name: "Burger", qty: 2 });
    expect(next).toHaveBeenCalledWith();
  });

  it("reports the failing field", () => {
    const next = vi.fn();
    validate(schema)({ body: { name: "Burger", qty: 0 } }, {}, next);
    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.details[0].field).toBe("qty");
  });
});

describe("error handler", () => {
  const handler = createErrorHandler({ logger: { error: vi.fn() } });

  it("maps application errors to their status code", () => {
    const res = fakeResponse();
    handler(new NotFoundError("Order not found"), {}, res, () => {});
    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ success: false, code: "NOT_FOUND", message: "Order not found" });
  });

  it("hides the details of unexpected errors", () => {
    const res = fakeResponse();
    handler(new Error("connection string mongodb://secret"), {}, res, () => {});
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain("secret");
  });

  it("maps duplicate-key and malformed-JSON errors", () => {
    const duplicate = fakeResponse();
    handler({ code: 11000 }, {}, duplicate, () => {});
    expect(duplicate.statusCode).toBe(409);

    const badJson = fakeResponse();
    handler({ type: "entity.parse.failed" }, {}, badJson, () => {});
    expect(badJson.statusCode).toBe(400);
  });

  it("asyncHandler forwards a rejected promise to next()", async () => {
    const next = vi.fn();
    const boom = new Error("boom");
    await asyncHandler(async () => { throw boom; })({}, {}, next);
    expect(next).toHaveBeenCalledWith(boom);
  });
});

describe("configuration", () => {
  it("has safe development defaults", () => {
    const config = loadConfig({});
    expect(config).toMatchObject({ port: 4000, deliveryFee: 150, minOrderAmount: 300, rateLimitEnabled: false });
    expect(Object.isFrozen(config)).toBe(true);
  });

  it("refuses to start in production without a JWT secret", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow("JWT_SECRET");
    expect(loadConfig({ NODE_ENV: "production", JWT_SECRET: "x" }).rateLimitEnabled).toBe(true);
  });

  it("parses lists and rejects non-numeric numbers", () => {
    expect(loadConfig({ CORS_ORIGINS: "http://a.test, http://b.test" }).corsOrigins).toEqual([
      "http://a.test",
      "http://b.test",
    ]);
    expect(() => loadConfig({ PORT: "abc" })).toThrow("Invalid numeric");
  });
});

describe("DashboardService", () => {
  it("summarises orders, revenue, customers and best sellers", async () => {
    const now = new Date("2026-06-10T12:00:00Z");
    const { repositories, services } = buildTestContainer({ overrides: { clock: () => now } });

    const ali = await repositories.users.create({ name: "Ali", email: "ali@example.com", password: "x" });
    await repositories.users.create({ name: "Boss", email: "boss@example.com", password: "x", role: "admin" });
    const burger = await repositories.foods.create(aFood({ name: "Zinger Burger", price: 550 }));
    const fries = await repositories.foods.create(aFood({ name: "French Fries", price: 250 }));

    const order = (items) =>
      services.orderService.placeOrder(ali._id, { items, address: anAddress(), paymentMethod: "cod" });

    await order([{ foodId: burger._id, quantity: 2 }]); // 1250
    await order([{ foodId: burger._id, quantity: 1 }, { foodId: fries._id, quantity: 1 }]); // 950
    const cancelled = await order([{ foodId: fries._id, quantity: 4 }]); // 1150, cancelled below
    await services.orderService.updateStatus(cancelled._id, OrderStatus.CANCELLED);

    const stats = await services.dashboardService.getStats();

    expect(stats).toMatchObject({
      totalOrders: 3,
      totalRevenue: 2200,
      averageOrderValue: 1100,
      totalCustomers: 1,
      totalMenuItems: 2,
    });
    expect(stats.ordersByStatus).toMatchObject({ "Order Processing": 2, Cancelled: 1, Delivered: 0 });
    expect(stats.topItems[0]).toEqual({ name: "Zinger Burger", quantity: 3, revenue: 1650 });
    expect(stats.revenueLast7Days).toHaveLength(7);
    expect(stats.revenueLast7Days.at(-1)).toEqual({ date: "2026-06-10", revenue: 2200, orders: 2 });
    expect(stats.recentOrders).toHaveLength(3);
  });
});

describe("seeder", () => {
  const quiet = { info: vi.fn(), warn: vi.fn() };

  it("fills an empty database once and is safe to run again", async () => {
    const container = buildTestContainer({
      env: { ADMIN_EMAIL: "admin@foodify.test", ADMIN_PASSWORD: "Admin@12345" },
    });

    const first = await seedDatabase({ ...container, logger: quiet });
    expect(first.foods).toBeGreaterThan(20);
    expect(first).toMatchObject({ promos: 3, adminCreated: true });

    const second = await seedDatabase({ ...container, logger: quiet });
    expect(second).toEqual({ foods: 0, promos: 0, adminCreated: false });

    const session = await container.services.authService.loginAdmin({
      email: "admin@foodify.test",
      password: "Admin@12345",
    });
    expect(session.user.role).toBe("admin");
  });

  it("creates no admin when credentials are not configured", async () => {
    const container = buildTestContainer();
    const summary = await seedDatabase({ ...container, logger: quiet });
    expect(summary.adminCreated).toBe(false);
    expect(await container.repositories.users.count()).toBe(0);
  });
});
