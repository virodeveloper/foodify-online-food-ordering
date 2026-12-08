import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApiHarness } from "../helpers/apiHarness.js";
import { aFood } from "../helpers/fixtures.js";
import { startTestDatabase } from "../helpers/testDatabase.js";

describe("Menu and cart API", () => {
  let database;
  let harness;
  let admin;
  let customer;

  beforeAll(async () => {
    database = await startTestDatabase();
    harness = createApiHarness();
  });
  beforeEach(async () => {
    await database.clear();
    admin = await harness.loginAdmin();
    customer = await harness.registerCustomer();
  });
  afterAll(() => database.stop());

  describe("menu", () => {
    it("lets anyone browse the menu, with category and search filters", async () => {
      await harness.addFood(admin.headers, { name: "Zinger Burger", category: "Burgers" });
      await harness.addFood(admin.headers, { name: "Margherita Pizza", category: "Pizza", type: "Veg" });

      const all = await harness.api.get("/api/food/list");
      expect(all.status).toBe(200);
      expect(all.body.food).toHaveLength(2);

      const pizzas = await harness.api.get("/api/food/list").query({ category: "Pizza" });
      expect(pizzas.body.food.map((f) => f.name)).toEqual(["Margherita Pizza"]);

      const search = await harness.api.get("/api/food/list").query({ search: "zing" });
      expect(search.body.food.map((f) => f.name)).toEqual(["Zinger Burger"]);
    });

    it("only an admin can add, edit or remove menu items", async () => {
      const anonymous = await harness.api.post("/api/food/add").send(aFood());
      expect(anonymous.status).toBe(401);

      const asCustomer = await harness.api.post("/api/food/add").set(customer.headers).send(aFood());
      expect(asCustomer.status).toBe(403);

      const created = await harness.api.post("/api/food/add").set(admin.headers).send(aFood());
      expect(created.status).toBe(201);
      const id = created.body.data._id;

      const edited = await harness.api.put(`/api/food/${id}`).set(admin.headers).send({ price: 600, isAvailable: false });
      expect(edited.status).toBe(200);
      expect(edited.body.data).toMatchObject({ price: 600, isAvailable: false });

      expect((await harness.api.post("/api/food/remove").set(customer.headers).send({ id })).status).toBe(403);
      expect((await harness.api.post("/api/food/remove").set(admin.headers).send({ id })).status).toBe(200);
      expect((await harness.api.post("/api/food/remove").set(admin.headers).send({ id })).status).toBe(404);
      expect((await harness.api.get("/api/food/list")).body.food).toHaveLength(0);
    });

    it("validates menu items", async () => {
      const response = await harness.api
        .post("/api/food/add")
        .set(admin.headers)
        .send(aFood({ price: -5 }));
      expect(response.status).toBe(400);
      expect(response.body.details[0].field).toBe("price");

      const badImage = await harness.api
        .post("/api/food/add")
        .set(admin.headers)
        .send(aFood({ image: "not a url" }));
      expect(badImage.status).toBe(400);
    });
  });

  describe("cart", () => {
    it("requires a login", async () => {
      expect((await harness.api.post("/api/cart/get")).status).toBe(401);
      expect((await harness.api.post("/api/cart/add").send({ itemId: "x" })).status).toBe(401);
    });

    it("adds, removes and persists cart items per user", async () => {
      const burger = await harness.addFood(admin.headers);
      const other = await harness.registerCustomer({ email: "sara@example.com" });

      await harness.api.post("/api/cart/add").set(customer.headers).send({ itemId: burger._id });
      const added = await harness.api.post("/api/cart/add").set(customer.headers).send({ itemId: burger._id });
      expect(added.body.cartData).toEqual({ [burger._id]: 2 });

      const removed = await harness.api.post("/api/cart/remove").set(customer.headers).send({ itemId: burger._id });
      expect(removed.body.cartData).toEqual({ [burger._id]: 1 });

      const mine = await harness.api.post("/api/cart/get").set(customer.headers);
      expect(mine.body.cartData).toEqual({ [burger._id]: 1 });

      const theirs = await harness.api.post("/api/cart/get").set(other.headers);
      expect(theirs.body.cartData).toEqual({});
    });

    it("uses the identity in the token, not a userId in the body", async () => {
      const burger = await harness.addFood(admin.headers);
      const victim = await harness.registerCustomer({ email: "victim@example.com" });

      await harness.api
        .post("/api/cart/add")
        .set(customer.headers)
        .send({ itemId: burger._id, userId: victim.user.id });

      expect((await harness.api.post("/api/cart/get").set(victim.headers)).body.cartData).toEqual({});
      expect((await harness.api.post("/api/cart/get").set(customer.headers)).body.cartData).toEqual({
        [burger._id]: 1,
      });
    });

    it("refuses items that are not on the menu", async () => {
      const response = await harness.api
        .post("/api/cart/add")
        .set(customer.headers)
        .send({ itemId: "0123456789abcdef01234567" });
      expect(response.status).toBe(404);
    });
  });
});
