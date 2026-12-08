import { describe, expect, it } from "vitest";
import { ValidationError } from "../../src/core/errors.js";
import {
  DiscountStrategy,
  DiscountStrategyRegistry,
  FlatAmountDiscount,
  FreeDeliveryDiscount,
  PercentageDiscount,
} from "../../src/services/pricing/discountStrategies.js";
import { PricingService } from "../../src/services/pricing/PricingService.js";

const registry = () =>
  new DiscountStrategyRegistry([
    new PercentageDiscount(),
    new FlatAmountDiscount(),
    new FreeDeliveryDiscount(),
  ]);

const pricing = (discountStrategies = registry()) =>
  new PricingService({ discountStrategies, deliveryFee: 150, minOrderAmount: 300 });

const lines = [
  { price: 550, quantity: 2 },
  { price: 250, quantity: 1 },
]; // subtotal 1350

describe("discount strategies", () => {
  it("percentage: takes a share of the subtotal", () => {
    expect(new PercentageDiscount().calculate({ subtotal: 1350, deliveryFee: 150, value: 10 })).toBe(135);
  });

  it("amount: takes a fixed amount", () => {
    expect(new FlatAmountDiscount().calculate({ subtotal: 1350, deliveryFee: 150, value: 200 })).toBe(200);
  });

  it("free delivery: equals the delivery fee", () => {
    expect(new FreeDeliveryDiscount().calculate({ subtotal: 1350, deliveryFee: 150, value: 0 })).toBe(150);
  });

  it("each strategy validates its own value range", () => {
    expect(() => new PercentageDiscount().validateValue(101)).toThrow(ValidationError);
    expect(() => new PercentageDiscount().validateValue(0)).toThrow(ValidationError);
    expect(() => new FlatAmountDiscount().validateValue(0)).toThrow(ValidationError);
    expect(() => new FreeDeliveryDiscount().validateValue(0)).not.toThrow();
  });

  it("the registry rejects unknown discount types", () => {
    expect(() => registry().get("bogus")).toThrow(ValidationError);
    expect(registry().describe().map((d) => d.type)).toEqual(["percentage", "amount", "free_delivery"]);
  });
});

describe("PricingService", () => {
  it("adds the delivery fee when there is no promo", () => {
    expect(pricing().quote(lines)).toMatchObject({
      subtotal: 1350,
      discount: 0,
      deliveryFee: 150,
      total: 1500,
      promoCode: null,
      meetsMinimum: true,
    });
  });

  it("applies a percentage promo", () => {
    const quote = pricing().quote(lines, { promoCode: "SAVE10", discountType: "percentage", discount: 10 });
    expect(quote).toMatchObject({ discount: 135, total: 1365, promoCode: "SAVE10" });
  });

  it("applies a flat promo", () => {
    const quote = pricing().quote(lines, { promoCode: "FLAT200", discountType: "amount", discount: 200 });
    expect(quote).toMatchObject({ discount: 200, total: 1300 });
  });

  it("applies free delivery", () => {
    const quote = pricing().quote(lines, { promoCode: "FREEDEL", discountType: "free_delivery", discount: 0 });
    expect(quote).toMatchObject({ discount: 150, total: 1350 });
  });

  it("never lets a discount push the total below zero", () => {
    const quote = pricing().quote([{ price: 100, quantity: 1 }], {
      promoCode: "HUGE",
      discountType: "amount",
      discount: 5000,
    });
    expect(quote.total).toBe(0);
    expect(quote.discount).toBe(250);
  });

  it("charges nothing for an empty cart", () => {
    expect(pricing().quote([])).toMatchObject({ subtotal: 0, deliveryFee: 0, total: 0, meetsMinimum: false });
  });

  it("flags carts below the minimum order amount", () => {
    expect(pricing().quote([{ price: 250, quantity: 1 }]).meetsMinimum).toBe(false);
  });

  it("OCP: a brand-new discount type works without changing PricingService", () => {
    class BuyOverThousandGet300Off extends DiscountStrategy {
      get type() { return "big_basket"; }
      calculate({ subtotal }) { return subtotal >= 1000 ? 300 : 0; }
    }
    const extended = registry().register(new BuyOverThousandGet300Off());

    const quote = pricing(extended).quote(lines, { promoCode: "BIG", discountType: "big_basket", discount: 0 });
    expect(quote).toMatchObject({ discount: 300, total: 1200 });
  });
});
