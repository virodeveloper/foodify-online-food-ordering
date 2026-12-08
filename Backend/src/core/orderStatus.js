/**
 * Order lifecycle as a small state machine. The rules live in data, so a new
 * status is added by editing this table, not the service that uses it.
 */
export const OrderStatus = Object.freeze({
  PROCESSING: "Order Processing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
});

const TRANSITIONS = Object.freeze({
  [OrderStatus.PROCESSING]: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.CANCELLED],
  [OrderStatus.OUT_FOR_DELIVERY]: [OrderStatus.DELIVERED, OrderStatus.CANCELLED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
});

export const ORDER_STATUSES = Object.freeze(Object.values(OrderStatus));

export const isKnownStatus = (status) => ORDER_STATUSES.includes(status);

export const allowedNextStatuses = (status) => TRANSITIONS[status] ?? [];

export const canTransition = (from, to) => allowedNextStatuses(from).includes(to);
