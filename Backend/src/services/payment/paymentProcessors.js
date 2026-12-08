import { ValidationError } from "../../core/errors.js";

/**
 * Payment port + strategies.
 *
 * OrderService asks the registry for "the processor for this method" and calls
 * `charge()`. Every processor returns the same result shape and never needs
 * special handling by the caller, so they are interchangeable (Liskov
 * Substitution) and new gateways are added without editing OrderService
 * (Open/Closed).
 */
export class PaymentProcessor {
  /** Key sent by the client as `paymentMethod`. */
  get method() { throw new Error("PaymentProcessor.method is not implemented"); }
  get label() { return this.method; }
  /**
   * @param {{amount: number, orderRef: string}} request
   * @returns {Promise<{paid: boolean, reference: string | null}>}
   */
  async charge(request) { throw new Error("PaymentProcessor.charge() is not implemented"); }
}

export class CashOnDeliveryProcessor extends PaymentProcessor {
  get method() { return "cod"; }
  get label() { return "Cash on delivery"; }

  async charge() {
    // Money is collected by the rider, so nothing is paid yet.
    return { paid: false, reference: null };
  }
}

/**
 * Stands in for a real card gateway (Stripe, JazzCash, ...). It takes no card
 * details and always approves. A real gateway would be another subclass.
 */
export class SimulatedOnlinePaymentProcessor extends PaymentProcessor {
  get method() { return "online"; }
  get label() { return "Pay online (demo gateway)"; }

  async charge({ orderRef }) {
    return { paid: true, reference: `SIM-${orderRef}` };
  }
}

export class PaymentProcessorRegistry {
  constructor(processors = []) {
    this.processors = new Map();
    processors.forEach((processor) => this.register(processor));
  }

  register(processor) {
    this.processors.set(processor.method, processor);
    return this;
  }

  get(method) {
    const processor = this.processors.get(method);
    if (!processor) throw new ValidationError(`Unsupported payment method: ${method}`);
    return processor;
  }

  describe() {
    return [...this.processors.values()].map(({ method, label }) => ({ method, label }));
  }
}
