import { ConflictError, NotFoundError, ValidationError } from "../core/errors.js";

/**
 * Promo-code use cases. Which discount types exist is decided by the injected
 * DiscountStrategyRegistry, so this class never changes when a type is added.
 */
export class PromoService {
  constructor({ promos, discountStrategies, clock = () => new Date() }) {
    this.promos = promos;
    this.discountStrategies = discountStrategies;
    this.clock = clock;
  }

  listAll() {
    return this.promos.findAll();
  }

  discountTypes() {
    return this.discountStrategies.describe();
  }

  async create(data) {
    this.#assertValidDiscount(data.discountType, data.discount);
    if (await this.promos.findByCode(data.promoCode)) {
      throw new ConflictError("A promo code with this name already exists");
    }
    return this.promos.create({ ...data, createdAt: this.clock() });
  }

  async update(id, changes) {
    if (changes.discountType !== undefined || changes.discount !== undefined) {
      this.#assertValidDiscount(changes.discountType, changes.discount);
    }
    const promo = await this.promos.update(id, changes);
    if (!promo) throw new NotFoundError("Promo not found");
    return promo;
  }

  async remove(code) {
    const deleted = await this.promos.deleteByCode(code);
    if (!deleted) throw new NotFoundError("Promo not found");
  }

  /** Returns a promo that can be used right now, or throws. */
  async getUsable(code) {
    const promo = await this.promos.findByCode(code);
    if (!promo) throw new NotFoundError("Promo code not found");
    if (!promo.isActive) throw new ValidationError("This promo code is not active");
    if (new Date(promo.expiryDate) < this.clock()) {
      throw new ValidationError("This promo code has expired");
    }
    return promo;
  }

  #assertValidDiscount(type, value) {
    // get() throws for an unknown type; the strategy checks its own value range.
    this.discountStrategies.get(type).validateValue(value);
  }
}
