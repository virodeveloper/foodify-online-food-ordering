export const CATEGORIES = ["Burgers", "Pizza", "Biryani", "BBQ", "Pasta", "Sides", "Desserts", "Drinks"];

/** Mirrors the order state machine enforced by the API (Backend/src/core/orderStatus.js). */
export const NEXT_STATUSES = {
  "Order Processing": ["Out for delivery", "Cancelled"],
  "Out for delivery": ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export const PAYMENT_LABELS = { cod: "Cash on delivery", online: "Paid online" };

export const formatPrice = (amount) => `Rs ${Number(amount || 0).toLocaleString("en-PK")}`;
