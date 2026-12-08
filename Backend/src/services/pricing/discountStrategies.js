import { ValidationError } from "../../core/errors.js";

/**
 * Strategy pattern for promo-code discounts (Open/Closed Principle).
 *
 * The original project hard-coded `if (type === "percentage") ... else if
 * (type === "amount")` in the React cart page. Here every discount type is a
 * class with the same `calculate()` contract. A new kind of promotion is added
 * by writing one more class and registering it in container.js; PricingService,
 * PromoService and OrderService are not modified.
 */
export class DiscountStrategy {
  /** Unique key stored in `promo.discountType`. */
  get type() { throw new Error("DiscountStrategy.type is not implemented"); }
  /** Label shown in the admin panel. */
  get label() { return this.type; }
  /**
   * @param {{subtotal: number, deliveryFee: number, value: number}} input
   * @returns {number} discount amount (PricingService clamps it to the bill)
   */
  calculate(input) { throw new Error("DiscountStrategy.calculate() is not implemented"); }
  /** Throws ValidationError when `value` makes no sense for this strategy. */
  validateValue(value) {
    if (!(value >= 0)) throw new ValidationError("Discount must be zero or more");
  }
}

export class PercentageDiscount extends DiscountStrategy {
  get type() { return "percentage"; }
  get label() { return "Percentage off"; }

  calculate({ subtotal, value }) {
    return Math.round((subtotal * value) / 100);
  }

  validateValue(value) {
    if (!(value > 0 && value <= 100)) {
      throw new ValidationError("Percentage discount must be between 1 and 100");
    }
  }
}

export class FlatAmountDiscount extends DiscountStrategy {
  get type() { return "amount"; }
  get label() { return "Fixed amount off"; }

  calculate({ value }) {
    return value;
  }

  validateValue(value) {
    if (!(value > 0)) throw new ValidationError("Discount amount must be greater than zero");
  }
}

/** Added without changing any existing class: proof the design is open for extension. */
export class FreeDeliveryDiscount extends DiscountStrategy {
  get type() { return "free_delivery"; }
  get label() { return "Free delivery"; }

  calculate({ deliveryFee }) {
    return deliveryFee;
  }
}

export class DiscountStrategyRegistry {
  constructor(strategies = []) {
    this.strategies = new Map();
    strategies.forEach((strategy) => this.register(strategy));
  }

  register(strategy) {
    this.strategies.set(strategy.type, strategy);
    return this;
  }

  has(type) {
    return this.strategies.has(type);
  }

  get(type) {
    const strategy = this.strategies.get(type);
    if (!strategy) throw new ValidationError(`Unsupported discount type: ${type}`);
    return strategy;
  }

  describe() {
    return [...this.strategies.values()].map(({ type, label }) => ({ type, label }));
  }
}
