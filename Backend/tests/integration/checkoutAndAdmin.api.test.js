import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApiHarness } from "../helpers/apiHarness.js";
import { aPromo, anAddress } from "../helpers/fixtures.js";
import { startTestDatabase } from "../helpers/testDatabase.js";

describe("Checkout, promo and admin API", () => {
  let database;
  let harness;
  let admin;
  let customer;
  let burger;
  let fries;

  beforeAll(async () => {
    database = await startTestDatabase();
    harness = createApiHarness();
  });
  beforeEach(async () => {
    await database.clear();
    admin = await harness.loginAdmin();
    customer = await harness.registerCustomer();
    burger = await harness.addFood(admin.headers, { name: "Zinger Burger", price: 550 });
    fries = await harness.addFood(admin.headers, { name: "French Fries", price: 250, category: "Sides", type: "Veg" });
    await harness.api.post("/api/promo/add").set(admin.headers).send(aPromo({ promoCode: "SAVE10" }));
  });
  afterAll(() => database.stop());

  const checkout = (overrides = {}) => ({
    items: [
      { foodId: burger._id, quantity: 2 },
      { foodId: fries._id, quantity: 1 },
    ],
    address: anAddress(),
    paymentMethod: "cod",
    ...overrides,
  });

  describe("promo codes", () => {
    it("customers can check a code; only admins can manage codes", async () => {
      const check = await harness.api.post("/api/promo/check").send({ promoCode: "save10" });
      expect(check.status).toBe(200);
      expect(check.body.data).toMatchObject({ promoCode: "SAVE10", discount: 10, discountType: "percentage" });

      expect((await harness.api.post("/api/promo/check").send({ promoCode: "NOPE" })).status).toBe(404);
      expect((await harness.api.get("/api/promo/all")).status).toBe(401);
      expect((await harness.api.get("/api/promo/all").set(customer.headers)).status).toBe(403);
      expect((await harness.api.post("/api/promo/add").set(customer.headers).send(aPromo({ promoCode: "HACK" }))).status).toBe(403);

      const all = await harness.api.get("/api/promo/all").set(admin.headers);
      expect(all.body.data).toHaveLength(1);
    });

    it("admin can update, deactivate and delete a code", async () => {
      const [promo] = (await harness.api.get("/api/promo/all").set(admin.headers)).body.data;

      const updated = await harness.api
        .put("/api/promo/update")
        .set(admin.headers)
        .send({ ...aPromo(), promoId: promo._id, discount: 25, isActive: false });
      expect(updated.status).toBe(200);
      expect(updated.body.data).toMatchObject({ discount: 25, isActive: false });

      const check = await harness.api.post("/api/promo/check").send({ promoCode: "SAVE10" });
      expect(check.status).toBe(400);
      expect(check.body.message).toContain("not active");

      expect((await harness.api.post("/api/promo/delete").set(admin.headers).send({ promoCode: "SAVE10" })).status).toBe(200);
      expect((await harness.api.get("/api/promo/all").set(admin.headers)).body.data).toHaveLength(0);
    });

    it("rejects duplicate codes, unknown types and expired codes", async () => {
      const duplicate = await harness.api.post("/api/promo/add").set(admin.headers).send(aPromo());
      expect(duplicate.status).toBe(409);

      const badType = await harness.api
        .post("/api/promo/add")
        .set(admin.headers)
        .send(aPromo({ promoCode: "WEIRD", discountType: "bogus" }));
      expect(badType.status).toBe(400);

      await harness.api
        .post("/api/promo/add")
        .set(admin.headers)
        .send(aPromo({ promoCode: "OLD", expiryDate: "2020-01-01" }));
      const expired = await harness.api.post("/api/promo/check").send({ promoCode: "OLD" });
      expect(expired.status).toBe(400);
      expect(expired.body.message).toContain("expired");

      const types = await harness.api.get("/api/promo/types").set(admin.headers);
      expect(types.body.data.map((t) => t.type)).toEqual(["percentage", "amount", "free_delivery"]);
    });
  });

  describe("checkout", () => {
    it("quotes a cart with server-side prices", async () => {
      const response = await harness.api
        .post("/api/order/quote")
        .send({ items: checkout().items, promoCode: "SAVE10" });

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        subtotal: 1350,
        discount: 135,
        deliveryFee: 150,
        total: 1365,
        promoCode: "SAVE10",
        meetsMinimum: true,
      });
    });

    it("lists the available payment methods", async () => {
      const response = await harness.api.get("/api/order/payment-methods");
      expect(response.body.data.map((m) => m.method)).toEqual(["cod", "online"]);
    });

    it("requires a login to place an order", async () => {
      expect((await harness.api.post("/api/order/place").send(checkout())).status).toBe(401);
    });

    it("places an order end to end: prices it, stores it and empties the cart", async () => {
      await harness.api.post("/api/cart/add").set(customer.headers).send({ itemId: burger._id });

      const response = await harness.api
        .post("/api/order/place")
        .set(customer.headers)
        .send(checkout({ promoCode: "SAVE10", paymentMethod: "online" }));

      expect(response.status).toBe(201);
      expect(response.body.order).toMatchObject({
        userId: customer.user.id,
        status: "Order Processing",
        subtotal: 1350,
        discount: 135,
        deliveryFee: 150,
        amount: 1365,
        promoCode: "SAVE10",
        paymentMethod: "online",
        payment: true,
      });

      const cart = await harness.api.post("/api/cart/get").set(customer.headers);
      expect(cart.body.cartData).toEqual({});

      const mine = await harness.api.post("/api/order/user").set(customer.headers);
      expect(mine.body.data).toHaveLength(1);
      expect(mine.body.data[0].items.map((i) => i.name).sort()).toEqual(["French Fries", "Zinger Burger"]);
    });

    it("ignores a tampered amount and price sent by the client", async () => {
      const response = await harness.api
        .post("/api/order/place")
        .set(customer.headers)
        .send({ ...checkout(), amount: 1, items: [{ foodId: burger._id, quantity: 1, price: 1 }] });

      expect(response.status).toBe(201);
      expect(response.body.order.amount).toBe(700);
    });

    it("rejects invalid checkouts with 400", async () => {
      const cases = [
        checkout({ items: [] }),
        checkout({ items: [{ foodId: burger._id, quantity: 0 }] }),
        checkout({ items: [{ foodId: fries._id, quantity: 1 }] }), // below minimum
        checkout({ items: [{ foodId: "0123456789abcdef01234567", quantity: 1 }] }),
        checkout({ paymentMethod: "bitcoin" }),
        checkout({ address: anAddress({ phoneNumber: "abc" }) }),
        checkout({ address: { city: "Lahore" } }),
      ];
      for (const body of cases) {
        const response = await harness.api.post("/api/order/place").set(customer.headers).send(body);
        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
      }
      expect((await harness.api.get("/api/order/list").set(admin.headers)).body.data).toHaveLength(0);
    });

    it("customers only ever see their own orders", async () => {
      const sara = await harness.registerCustomer({ email: "sara@example.com" });
      await harness.api.post("/api/order/place").set(customer.headers).send(checkout());

      expect((await harness.api.post("/api/order/user").set(sara.headers)).body.data).toEqual([]);
      expect((await harness.api.get("/api/order/list").set(sara.headers)).status).toBe(403);
    });
  });

  describe("admin order management and dashboard", () => {
    it("admin lists all orders and moves one through its lifecycle", async () => {
      const placed = await harness.api.post("/api/order/place").set(customer.headers).send(checkout());
      const orderId = placed.body.order._id;

      expect((await harness.api.get("/api/order/list")).status).toBe(401);
      const list = await harness.api.get("/api/order/list").set(admin.headers);
      expect(list.body.data).toHaveLength(1);

      const asCustomer = await harness.api
        .post("/api/order/status")
        .set(customer.headers)
        .send({ orderId, status: "Delivered" });
      expect(asCustomer.status).toBe(403);

      const skipped = await harness.api
        .post("/api/order/status")
        .set(admin.headers)
        .send({ orderId, status: "Delivered" });
      expect(skipped.status).toBe(409);

      for (const status of ["Out for delivery", "Delivered"]) {
        const response = await harness.api.post("/api/order/status").set(admin.headers).send({ orderId, status });
        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe(status);
      }

      const mine = await harness.api.post("/api/order/user").set(customer.headers);
      expect(mine.body.data[0].status).toBe("Delivered");
    });

    it("dashboard statistics reflect real orders and are admin-only", async () => {
      await harness.api.post("/api/order/place").set(customer.headers).send(checkout());
      await harness.api
        .post("/api/order/place")
        .set(customer.headers)
        .send(checkout({ items: [{ foodId: burger._id, quantity: 1 }] }));

      expect((await harness.api.get("/api/admin/stats")).status).toBe(401);
      expect((await harness.api.get("/api/admin/stats").set(customer.headers)).status).toBe(403);

      const response = await harness.api.get("/api/admin/stats").set(admin.headers);
      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        totalOrders: 2,
        totalRevenue: 1500 + 700,
        totalCustomers: 1,
        totalMenuItems: 2,
      });
      expect(response.body.data.topItems[0]).toMatchObject({ name: "Zinger Burger", quantity: 3 });
    });
  });
});
