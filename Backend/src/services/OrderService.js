import { ConflictError, NotFoundError, ValidationError } from "../core/errors.js";
import { OrderStatus, allowedNextStatuses, canTransition, isKnownStatus } from "../core/orderStatus.js";

/**
 * Checkout and order-tracking use cases.
 *
 * Orchestrates collaborators that are all injected as abstractions:
 * repositories (foods, orders, carts), PromoService, PricingService and the
 * payment registry. It contains no pricing maths, no payment logic and no
 * database code of its own.
 */
export class OrderService {
  constructor({ orders, foods, carts, promoService, pricing, payments, clock = () => new Date() }) {
    this.orders = orders;
    this.foods = foods;
    this.carts = carts;
    this.promoService = promoService;
    this.pricing = pricing;
    this.payments = payments;
    this.clock = clock;
  }

  paymentMethods() {
    return this.payments.describe();
  }

  /** Price preview for the cart and checkout pages. Never trusts client prices. */
  async quote({ items, promoCode }) {
    const lines = await this.#resolveLines(items);
    const promo = promoCode ? await this.promoService.getUsable(promoCode) : null;
    return { lines, ...this.pricing.quote(lines, promo) };
  }

  async placeOrder(userId, { items, address, promoCode, paymentMethod }) {
    const { lines, ...bill } = await this.quote({ items, promoCode });

    if (!bill.meetsMinimum) {
      throw new ValidationError(`Minimum order amount is Rs ${bill.minOrderAmount}`);
    }

    const processor = this.payments.get(paymentMethod);
    const now = this.clock();
    const orderId = `FD-${now.getTime()}-${String(userId).slice(-4)}`;
    const payment = await processor.charge({ amount: bill.total, orderRef: orderId });

    const order = await this.orders.create({
      orderId,
      userId: String(userId),
      items: lines,
      subtotal: bill.subtotal,
      discount: bill.discount,
      deliveryFee: bill.deliveryFee,
      amount: bill.total,
      promoCode: bill.promoCode,
      address,
      status: OrderStatus.PROCESSING,
      date: now,
      paymentMethod: processor.method,
      payment: payment.paid,
      paymentReference: payment.reference,
    });

    await this.carts.clearCart(userId);
    return order;
  }

  listForUser(userId) {
    return this.orders.findByUser(userId);
  }

  listAll() {
    return this.orders.findAll();
  }

  async updateStatus(orderId, status) {
    if (!isKnownStatus(status)) throw new ValidationError(`Unknown order status: ${status}`);

    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundError("Order not found");
    if (order.status === status) return order;

    if (!canTransition(order.status, status)) {
      const allowed = allowedNextStatuses(order.status).join(", ") || "none";
      throw new ConflictError(
        `An order that is "${order.status}" cannot become "${status}" (allowed: ${allowed})`
      );
    }
    return this.orders.updateStatus(orderId, status);
  }

  /** Turns `[{foodId, quantity}]` into priced lines using database prices. */
  async #resolveLines(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ValidationError("Your cart is empty");
    }

    const quantities = new Map();
    for (const { foodId, quantity } of items) {
      quantities.set(foodId, (quantities.get(foodId) || 0) + quantity);
    }

    const foods = await this.foods.findByIds([...quantities.keys()]);
    if (foods.length !== quantities.size) {
      throw new ValidationError("Some items in your cart are no longer on the menu");
    }

    const unavailable = foods.find((food) => food.isAvailable === false);
    if (unavailable) {
      throw new ValidationError(`${unavailable.name} is currently unavailable`);
    }

    return foods.map((food) => ({
      foodId: food._id,
      name: food.name,
      price: food.price,
      image: food.image,
      quantity: quantities.get(food._id),
    }));
  }
}
