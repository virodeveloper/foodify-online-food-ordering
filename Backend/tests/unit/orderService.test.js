import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, NotFoundError, ValidationError } from "../../src/core/errors.js";
import { OrderStatus, allowedNextStatuses, canTransition } from "../../src/core/orderStatus.js";
import {
  PaymentProcessor,
  PaymentProcessorRegistry,
} from "../../src/services/payment/paymentProcessors.js";
import { aFood, aPromo, anAddress, buildTestContainer } from "../helpers/fixtures.js";

describe("OrderService", () => {
  let repos;
  let orderService;
  let user;
  let burger;
  let fries;

  const fixedNow = new Date("2026-06-01T12:00:00Z");

  beforeEach(async () => {
    const container = buildTestContainer({ overrides: { clock: () => fixedNow } });
    repos = container.repositories;
    orderService = container.services.orderService;

    user = await repos.users.create({ name: "Ali", email: "ali@example.com", password: "x" });
    burger = await repos.foods.create(aFood({ name: "Zinger Burger", price: 550 }));
    fries = await repos.foods.create(aFood({ name: "French Fries", price: 250, category: "Sides" }));
    await repos.promos.create(aPromo({ promoCode: "SAVE10", discount: 10 }));
  });

  const checkout = (overrides = {}) => ({
    items: [
      { foodId: burger._id, quantity: 2 },
      { foodId: fries._id, quantity: 1 },
    ],
    address: anAddress(),
    paymentMethod: "cod",
    ...overrides,
  });

  describe("quote", () => {
    it("prices the cart from database prices", async () => {
      const quote = await orderService.quote(checkout());
      expect(quote).toMatchObject({ subtotal: 1350, deliveryFee: 150, discount: 0, total: 1500 });
      expect(quote.lines).toHaveLength(2);
    });

    it("merges duplicate lines for the same food", async () => {
      const quote = await orderService.quote({
        items: [
          { foodId: burger._id, quantity: 1 },
          { foodId: burger._id, quantity: 2 },
        ],
      });
      expect(quote.lines).toEqual([expect.objectContaining({ foodId: burger._id, quantity: 3 })]);
      expect(quote.subtotal).toBe(1650);
    });

    it("rejects an empty cart and unknown items", async () => {
      await expect(orderService.quote({ items: [] })).rejects.toThrow(ValidationError);
      await expect(
        orderService.quote({ items: [{ foodId: "missing", quantity: 1 }] })
      ).rejects.toThrow("no longer on the menu");
    });

    it("rejects an item the kitchen marked unavailable", async () => {
      await repos.foods.update(fries._id, { isAvailable: false });
      await expect(orderService.quote(checkout())).rejects.toThrow("French Fries is currently unavailable");
    });
  });

  describe("placeOrder", () => {
    it("creates a cash-on-delivery order that is not paid yet", async () => {
      const order = await orderService.placeOrder(user._id, checkout());

      expect(order).toMatchObject({
        userId: user._id,
        status: OrderStatus.PROCESSING,
        subtotal: 1350,
        deliveryFee: 150,
        amount: 1500,
        paymentMethod: "cod",
        payment: false,
        paymentReference: null,
      });
      expect(order.orderId).toMatch(/^FD-/);
      expect(new Date(order.date)).toEqual(fixedNow);
    });

    it("marks an online order as paid with a gateway reference", async () => {
      const order = await orderService.placeOrder(user._id, checkout({ paymentMethod: "online" }));
      expect(order.payment).toBe(true);
      expect(order.paymentReference).toBe(`SIM-${order.orderId}`);
    });

    it("applies a valid promo code", async () => {
      const order = await orderService.placeOrder(user._id, checkout({ promoCode: "save10" }));
      expect(order).toMatchObject({ discount: 135, amount: 1365, promoCode: "SAVE10" });
    });

    it("ignores any price the client sends: only database prices count", async () => {
      const order = await orderService.placeOrder(
        user._id,
        checkout({ items: [{ foodId: burger._id, quantity: 1, price: 1 }], amount: 1 })
      );
      expect(order.amount).toBe(700);
      expect(order.items[0].price).toBe(550);
    });

    it("snapshots item names and prices so later menu edits do not rewrite history", async () => {
      const order = await orderService.placeOrder(user._id, checkout());
      await repos.foods.update(burger._id, { price: 9999, name: "Renamed" });

      const [saved] = await orderService.listForUser(user._id);
      expect(saved._id).toBe(order._id);
      expect(saved.items.find((i) => i.foodId === burger._id)).toMatchObject({
        name: "Zinger Burger",
        price: 550,
      });
    });

    it("empties the customer's cart after a successful order", async () => {
      await repos.carts.saveCart(user._id, { [burger._id]: 2 });
      await orderService.placeOrder(user._id, checkout());
      expect(await repos.carts.getCart(user._id)).toEqual({});
    });

    it("refuses orders below the minimum amount and keeps the cart", async () => {
      await repos.carts.saveCart(user._id, { [fries._id]: 1 });

      await expect(
        orderService.placeOrder(user._id, checkout({ items: [{ foodId: fries._id, quantity: 1 }] }))
      ).rejects.toThrow("Minimum order amount is Rs 300");

      expect(await repos.orders.findAll()).toHaveLength(0);
      expect(await repos.carts.getCart(user._id)).toEqual({ [fries._id]: 1 });
    });

    it("refuses an unknown payment method, an expired promo and an inactive promo", async () => {
      await repos.promos.create(aPromo({ promoCode: "OLD", expiryDate: new Date("2020-01-01") }));
      await repos.promos.create(aPromo({ promoCode: "OFF", isActive: false }));

      await expect(orderService.placeOrder(user._id, checkout({ paymentMethod: "bitcoin" }))).rejects.toThrow(
        "Unsupported payment method"
      );
      await expect(orderService.placeOrder(user._id, checkout({ promoCode: "OLD" }))).rejects.toThrow("expired");
      await expect(orderService.placeOrder(user._id, checkout({ promoCode: "OFF" }))).rejects.toThrow("not active");
      await expect(orderService.placeOrder(user._id, checkout({ promoCode: "NOPE" }))).rejects.toThrow(NotFoundError);
    });

    it("LSP/OCP: any PaymentProcessor subclass can be plugged in unchanged", async () => {
      class WalletProcessor extends PaymentProcessor {
        get method() { return "wallet"; }
        async charge({ amount }) { return { paid: true, reference: `WALLET-${amount}` }; }
      }
      const container = buildTestContainer({
        overrides: { payments: new PaymentProcessorRegistry([new WalletProcessor()]) },
      });
      const food = await container.repositories.foods.create(aFood({ price: 500 }));

      const order = await container.services.orderService.placeOrder("user-1", {
        items: [{ foodId: food._id, quantity: 1 }],
        address: anAddress(),
        paymentMethod: "wallet",
      });

      expect(order).toMatchObject({ paymentMethod: "wallet", payment: true, paymentReference: "WALLET-650" });
    });
  });

  describe("order status", () => {
    it("follows processing -> out for delivery -> delivered", async () => {
      const order = await orderService.placeOrder(user._id, checkout());

      const shipped = await orderService.updateStatus(order._id, OrderStatus.OUT_FOR_DELIVERY);
      expect(shipped.status).toBe(OrderStatus.OUT_FOR_DELIVERY);

      const delivered = await orderService.updateStatus(order._id, OrderStatus.DELIVERED);
      expect(delivered.status).toBe(OrderStatus.DELIVERED);
    });

    it("refuses to skip a step or to reopen a finished order", async () => {
      const order = await orderService.placeOrder(user._id, checkout());

      await expect(orderService.updateStatus(order._id, OrderStatus.DELIVERED)).rejects.toThrow(ConflictError);

      await orderService.updateStatus(order._id, OrderStatus.CANCELLED);
      await expect(orderService.updateStatus(order._id, OrderStatus.PROCESSING)).rejects.toThrow(ConflictError);
    });

    it("is idempotent when the status does not change", async () => {
      const order = await orderService.placeOrder(user._id, checkout());
      const same = await orderService.updateStatus(order._id, OrderStatus.PROCESSING);
      expect(same.status).toBe(OrderStatus.PROCESSING);
    });

    it("rejects unknown statuses and unknown orders", async () => {
      const order = await orderService.placeOrder(user._id, checkout());
      await expect(orderService.updateStatus(order._id, "Teleported")).rejects.toThrow(ValidationError);
      await expect(orderService.updateStatus("missing", OrderStatus.DELIVERED)).rejects.toThrow(NotFoundError);
    });

    it("state machine table", () => {
      expect(canTransition(OrderStatus.PROCESSING, OrderStatus.OUT_FOR_DELIVERY)).toBe(true);
      expect(canTransition(OrderStatus.DELIVERED, OrderStatus.CANCELLED)).toBe(false);
      expect(allowedNextStatuses(OrderStatus.CANCELLED)).toEqual([]);
      expect(allowedNextStatuses("???")).toEqual([]);
    });
  });

  it("lists each customer's own orders and all orders for the admin", async () => {
    const other = await repos.users.create({ name: "Sara", email: "sara@example.com", password: "x" });
    await orderService.placeOrder(user._id, checkout());
    await orderService.placeOrder(other._id, checkout());

    expect(await orderService.listForUser(user._id)).toHaveLength(1);
    expect(await orderService.listAll()).toHaveLength(2);
    expect(orderService.paymentMethods().map((m) => m.method)).toEqual(["cod", "online"]);
  });
});
