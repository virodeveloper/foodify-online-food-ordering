import { beforeEach, describe, expect, it } from "vitest";
import { aFood, aPromo } from "../helpers/fixtures.js";

/**
 * Repository contract tests.
 *
 * The same expectations are run against the in-memory repositories (unit
 * tests) and the MongoDB repositories (integration tests). If both pass, a
 * service cannot tell them apart, which is the Liskov Substitution Principle
 * checked by a machine.
 *
 * @param {string} label
 * @param {() => object | Promise<object>} createRepositories  fresh, empty repositories
 */
export function describeRepositoryContract(label, createRepositories) {
  describe(`repository contract: ${label}`, () => {
    let repos;

    beforeEach(async () => {
      repos = await createRepositories();
    });

    describe("FoodRepository", () => {
      it("creates a food with a string _id and reads it back", async () => {
        const created = await repos.foods.create(aFood());
        expect(typeof created._id).toBe("string");
        expect(await repos.foods.findById(created._id)).toMatchObject({
          _id: created._id,
          name: "Zinger Burger",
          price: 550,
        });
      });

      it("returns null for an unknown or malformed id", async () => {
        expect(await repos.foods.findById("0123456789abcdef01234567")).toBeNull();
        expect(await repos.foods.findById("not-an-id")).toBeNull();
      });

      it("filters by category and by case-insensitive name search", async () => {
        await repos.foods.create(aFood({ name: "Zinger Burger", category: "Burgers" }));
        await repos.foods.create(aFood({ name: "Margherita Pizza", category: "Pizza" }));

        expect(await repos.foods.findAll()).toHaveLength(2);
        expect((await repos.foods.findAll({ category: "Pizza" })).map((f) => f.name)).toEqual([
          "Margherita Pizza",
        ]);
        expect((await repos.foods.findAll({ search: "zing" })).map((f) => f.name)).toEqual([
          "Zinger Burger",
        ]);
      });

      it("findByIds skips ids that do not exist", async () => {
        const burger = await repos.foods.create(aFood());
        const found = await repos.foods.findByIds([burger._id, "0123456789abcdef01234567", "junk"]);
        expect(found.map((f) => f._id)).toEqual([burger._id]);
      });

      it("updates, counts and deletes", async () => {
        const burger = await repos.foods.create(aFood());
        expect(await repos.foods.count()).toBe(1);

        const updated = await repos.foods.update(burger._id, { price: 600 });
        expect(updated.price).toBe(600);
        expect(await repos.foods.update("0123456789abcdef01234567", { price: 1 })).toBeNull();

        expect(await repos.foods.delete(burger._id)).toBe(true);
        expect(await repos.foods.delete(burger._id)).toBe(false);
        expect(await repos.foods.count()).toBe(0);
      });
    });

    describe("UserAccountRepository + CartRepository", () => {
      const newUser = (overrides = {}) => ({
        name: "Ali",
        email: "Ali@Example.com",
        password: "hashed",
        ...overrides,
      });

      it("stores emails lower-cased and finds them case-insensitively", async () => {
        const user = await repos.users.create(newUser());
        expect(user.email).toBe("ali@example.com");
        expect(user.role).toBe("user");
        expect((await repos.users.findByEmail("ALI@example.com"))._id).toBe(user._id);
        expect(await repos.users.findByEmail("nobody@example.com")).toBeNull();
      });

      it("never exposes the cart on an account", async () => {
        const user = await repos.users.create(newUser());
        expect(user).not.toHaveProperty("cartData");
        expect(await repos.users.findById(user._id)).not.toHaveProperty("cartData");
      });

      it("counts users, optionally by role", async () => {
        await repos.users.create(newUser());
        await repos.users.create(newUser({ email: "boss@example.com", role: "admin" }));
        expect(await repos.users.count()).toBe(2);
        expect(await repos.users.count({ role: "admin" })).toBe(1);
      });

      it("starts with an empty cart, saves it and clears it", async () => {
        const user = await repos.users.create(newUser());
        expect(await repos.carts.getCart(user._id)).toEqual({});

        await repos.carts.saveCart(user._id, { abc: 2 });
        expect(await repos.carts.getCart(user._id)).toEqual({ abc: 2 });

        await repos.carts.clearCart(user._id);
        expect(await repos.carts.getCart(user._id)).toEqual({});
      });

      it("returns null as the cart of a user that does not exist", async () => {
        expect(await repos.carts.getCart("0123456789abcdef01234567")).toBeNull();
      });
    });

    describe("OrderRepository", () => {
      const newOrder = (overrides = {}) => ({
        orderId: `FD-${Math.random()}`,
        userId: "user-1",
        items: [{ foodId: "f1", name: "Zinger Burger", price: 550, quantity: 2 }],
        subtotal: 1100,
        discount: 0,
        deliveryFee: 150,
        amount: 1250,
        address: { city: "Lahore" },
        paymentMethod: "cod",
        payment: false,
        date: new Date("2026-01-01T10:00:00Z"),
        ...overrides,
      });

      it("creates an order in the processing state", async () => {
        const order = await repos.orders.create(newOrder());
        expect(order.status).toBe("Order Processing");
        expect(await repos.orders.findById(order._id)).toMatchObject({ amount: 1250 });
      });

      it("lists a user's orders newest first", async () => {
        await repos.orders.create(newOrder({ amount: 1, date: new Date("2026-01-01") }));
        await repos.orders.create(newOrder({ amount: 2, date: new Date("2026-03-01") }));
        await repos.orders.create(newOrder({ amount: 3, userId: "user-2" }));

        expect((await repos.orders.findByUser("user-1")).map((o) => o.amount)).toEqual([2, 1]);
        expect(await repos.orders.findAll()).toHaveLength(3);
      });

      it("updates the status and returns null for an unknown order", async () => {
        const order = await repos.orders.create(newOrder());
        const updated = await repos.orders.updateStatus(order._id, "Delivered");
        expect(updated.status).toBe("Delivered");
        expect(await repos.orders.updateStatus("0123456789abcdef01234567", "Delivered")).toBeNull();
      });
    });

    describe("PromoRepository", () => {
      it("stores codes upper-cased and finds them case-insensitively", async () => {
        const promo = await repos.promos.create(aPromo({ promoCode: "save10" }));
        expect(promo.promoCode).toBe("SAVE10");
        expect((await repos.promos.findByCode(" save10 "))._id).toBe(promo._id);
        expect(await repos.promos.findByCode("NOPE")).toBeNull();
      });

      it("updates and deletes by code", async () => {
        const promo = await repos.promos.create(aPromo());
        const updated = await repos.promos.update(promo._id, { discount: 25, isActive: false });
        expect(updated).toMatchObject({ discount: 25, isActive: false });

        expect(await repos.promos.deleteByCode("save10")).toBe(true);
        expect(await repos.promos.deleteByCode("save10")).toBe(false);
        expect(await repos.promos.findAll()).toHaveLength(0);
      });
    });
  });
}
