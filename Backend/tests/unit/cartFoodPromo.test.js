import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, NotFoundError, ValidationError } from "../../src/core/errors.js";
import { aFood, aPromo, buildTestContainer } from "../helpers/fixtures.js";

describe("CartService", () => {
  let repos;
  let cartService;
  let user;
  let burger;

  beforeEach(async () => {
    const container = buildTestContainer();
    repos = container.repositories;
    cartService = container.services.cartService;
    user = await repos.users.create({ name: "Ali", email: "ali@example.com", password: "x" });
    burger = await repos.foods.create(aFood());
  });

  it("adds an item and increments its quantity", async () => {
    await cartService.addItem(user._id, burger._id);
    const cart = await cartService.addItem(user._id, burger._id);
    expect(cart).toEqual({ [burger._id]: 2 });
    expect(await cartService.getCart(user._id)).toEqual({ [burger._id]: 2 });
  });

  it("decrements an item and removes it when the quantity reaches zero", async () => {
    await cartService.addItem(user._id, burger._id);
    await cartService.addItem(user._id, burger._id);

    expect(await cartService.removeItem(user._id, burger._id)).toEqual({ [burger._id]: 1 });
    expect(await cartService.removeItem(user._id, burger._id)).toEqual({});
  });

  it("removing something that is not in the cart is harmless", async () => {
    expect(await cartService.removeItem(user._id, "anything")).toEqual({});
  });

  it("refuses food that is not on the menu and users that do not exist", async () => {
    await expect(cartService.addItem(user._id, "missing")).rejects.toThrow(NotFoundError);
    await expect(cartService.getCart("ghost")).rejects.toThrow(NotFoundError);
  });

  it("clears the cart", async () => {
    await cartService.addItem(user._id, burger._id);
    await cartService.clear(user._id);
    expect(await cartService.getCart(user._id)).toEqual({});
  });
});

describe("FoodService", () => {
  let foodService;

  beforeEach(() => {
    foodService = buildTestContainer().services.foodService;
  });

  it("adds, lists, updates and removes menu items", async () => {
    const pizza = await foodService.add(aFood({ name: "Margherita Pizza", category: "Pizza" }));
    await foodService.add(aFood());

    expect(await foodService.list()).toHaveLength(2);
    expect(await foodService.list({ category: "Pizza" })).toHaveLength(1);
    expect((await foodService.get(pizza._id)).name).toBe("Margherita Pizza");

    expect((await foodService.update(pizza._id, { price: 999 })).price).toBe(999);

    await foodService.remove(pizza._id);
    expect(await foodService.list()).toHaveLength(1);
  });

  it("reports missing items as NotFound", async () => {
    await expect(foodService.get("missing")).rejects.toThrow(NotFoundError);
    await expect(foodService.update("missing", { price: 1 })).rejects.toThrow(NotFoundError);
    await expect(foodService.remove("missing")).rejects.toThrow(NotFoundError);
  });
});

describe("PromoService", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  let promoService;

  beforeEach(() => {
    promoService = buildTestContainer({ overrides: { clock: () => now } }).services.promoService;
  });

  it("creates a promo, stamps the creation time and normalises the code", async () => {
    const promo = await promoService.create(aPromo({ promoCode: "save10" }));
    expect(promo.promoCode).toBe("SAVE10");
    expect(new Date(promo.createdAt)).toEqual(now);
  });

  it("rejects duplicates, unknown discount types and out-of-range values", async () => {
    await promoService.create(aPromo());
    await expect(promoService.create(aPromo())).rejects.toThrow(ConflictError);
    await expect(promoService.create(aPromo({ promoCode: "X1", discountType: "bogus" }))).rejects.toThrow(ValidationError);
    await expect(promoService.create(aPromo({ promoCode: "X2", discount: 150 }))).rejects.toThrow(
      "Percentage discount must be between 1 and 100"
    );
  });

  it("only hands out promos that are active and not expired", async () => {
    await promoService.create(aPromo({ promoCode: "GOOD" }));
    await promoService.create(aPromo({ promoCode: "OFF", isActive: false }));
    await promoService.create(aPromo({ promoCode: "OLD", expiryDate: new Date("2026-05-31") }));

    expect((await promoService.getUsable("good")).promoCode).toBe("GOOD");
    await expect(promoService.getUsable("OFF")).rejects.toThrow("not active");
    await expect(promoService.getUsable("OLD")).rejects.toThrow("expired");
    await expect(promoService.getUsable("NOPE")).rejects.toThrow(NotFoundError);
  });

  it("updates and removes promos", async () => {
    const promo = await promoService.create(aPromo());
    const updated = await promoService.update(promo._id, { ...aPromo(), discount: 20 });
    expect(updated.discount).toBe(20);

    await promoService.remove("SAVE10");
    expect(await promoService.listAll()).toHaveLength(0);
    await expect(promoService.remove("SAVE10")).rejects.toThrow(NotFoundError);
    await expect(promoService.update("missing", aPromo())).rejects.toThrow(NotFoundError);
  });

  it("lists the discount types the system supports", () => {
    expect(promoService.discountTypes()).toEqual([
      { type: "percentage", label: "Percentage off" },
      { type: "amount", label: "Fixed amount off" },
      { type: "free_delivery", label: "Free delivery" },
    ]);
  });
});
