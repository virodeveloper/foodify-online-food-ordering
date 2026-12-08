import { describe, expect, it } from "vitest";
import {
  addOne,
  cartLines,
  cartSubtotal,
  countItems,
  filterFoods,
  formatPrice,
  removeOne,
  toOrderItems,
} from "./cart.js";

const foods = [
  { _id: "a", name: "Zinger Burger", price: 550, category: "Burgers" },
  { _id: "b", name: "French Fries", price: 250, category: "Sides" },
  { _id: "c", name: "Margherita Pizza", price: 1100, category: "Pizza" },
];

describe("cart helpers", () => {
  it("counts units, ignoring zero and negative quantities", () => {
    expect(countItems({ a: 2, b: 1, c: 0, d: -3 })).toBe(3);
    expect(countItems({})).toBe(0);
    expect(countItems(undefined)).toBe(0);
  });

  it("adds one without mutating the original cart", () => {
    const cart = { a: 1 };
    expect(addOne(cart, "a")).toEqual({ a: 2 });
    expect(addOne(cart, "b")).toEqual({ a: 1, b: 1 });
    expect(cart).toEqual({ a: 1 });
  });

  it("removes one and drops the item at zero", () => {
    expect(removeOne({ a: 2 }, "a")).toEqual({ a: 1 });
    expect(removeOne({ a: 1, b: 1 }, "a")).toEqual({ b: 1 });
    expect(removeOne({ b: 1 }, "missing")).toEqual({ b: 1 });
  });

  it("converts the cart to the API order format", () => {
    expect(toOrderItems({ a: 2, b: 0, c: 1 })).toEqual([
      { foodId: "a", quantity: 2 },
      { foodId: "c", quantity: 1 },
    ]);
  });

  it("builds display lines and skips items no longer on the menu", () => {
    const lines = cartLines({ a: 2, gone: 5 }, foods);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ name: "Zinger Burger", quantity: 2 });
    expect(cartSubtotal({ a: 2, b: 1 }, foods)).toBe(1350);
  });

  it("formats prices in rupees", () => {
    expect(formatPrice(1350)).toBe("Rs 1,350");
    expect(formatPrice(0)).toBe("Rs 0");
    expect(formatPrice(undefined)).toBe("Rs 0");
  });

  it("filters the menu by category and search text", () => {
    expect(filterFoods(foods)).toHaveLength(3);
    expect(filterFoods(foods, { category: "Pizza" }).map((f) => f._id)).toEqual(["c"]);
    expect(filterFoods(foods, { search: " FRI " }).map((f) => f._id)).toEqual(["b"]);
    expect(filterFoods(foods, { category: "Pizza", search: "burger" })).toEqual([]);
  });
});
