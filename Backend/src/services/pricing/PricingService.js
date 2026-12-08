/**
 * Single responsibility: turn order lines (+ an optional promo) into a bill.
 *
 * The original project calculated the total in the browser and the API trusted
 * whatever amount the client posted. Pricing now happens on the server from
 * prices stored in the database.
 */
export class PricingService {
  constructor({ discountStrategies, deliveryFee, minOrderAmount }) {
    this.discountStrategies = discountStrategies;
    this.deliveryFee = deliveryFee;
    this.minOrderAmount = minOrderAmount;
  }

  /**
   * @param {{price: number, quantity: number}[]} lines
   * @param {{discountType: string, discount: number, promoCode: string} | null} [promo]
   */
  quote(lines, promo = null) {
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const deliveryFee = subtotal > 0 ? this.deliveryFee : 0;

    let discount = 0;
    if (promo && subtotal > 0) {
      const strategy = this.discountStrategies.get(promo.discountType);
      const raw = strategy.calculate({ subtotal, deliveryFee, value: promo.discount });
      // A discount can never make the bill negative.
      discount = Math.min(Math.max(raw, 0), subtotal + deliveryFee);
    }

    return {
      subtotal,
      discount,
      deliveryFee,
      total: subtotal + deliveryFee - discount,
      promoCode: promo && subtotal > 0 ? promo.promoCode : null,
      minOrderAmount: this.minOrderAmount,
      meetsMinimum: subtotal >= this.minOrderAmount,
    };
  }
}
