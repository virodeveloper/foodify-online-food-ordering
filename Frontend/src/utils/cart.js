/** Pure cart helpers: no React, no network, easy to unit test. */

export const EMPTY_QUOTE = Object.freeze({
  subtotal: 0,
  discount: 0,
  deliveryFee: 0,
  total: 0,
  promoCode: null,
  minOrderAmount: 0,
  meetsMinimum: false,
});

/** Total number of units in a `{ [foodId]: quantity }` cart. */
export const countItems = (cart) =>
  Object.values(cart || {}).reduce((sum, quantity) => sum + (quantity > 0 ? quantity : 0), 0);

export const addOne = (cart, itemId) => ({ ...cart, [itemId]: (cart[itemId] || 0) + 1 });

export const removeOne = (cart, itemId) => {
  const next = { ...cart };
  if (next[itemId] > 1) next[itemId] -= 1;
  else delete next[itemId];
  return next;
};

/** Shape the API expects: `[{ foodId, quantity }]`. */
export const toOrderItems = (cart) =>
  Object.entries(cart || {})
    .filter(([, quantity]) => quantity > 0)
    .map(([foodId, quantity]) => ({ foodId, quantity }));

/** Cart rows for display: menu item + quantity, skipping items no longer on the menu. */
export const cartLines = (cart, foods) =>
  (foods || [])
    .filter((food) => cart?.[food._id] > 0)
    .map((food) => ({ ...food, quantity: cart[food._id] }));

export const cartSubtotal = (cart, foods) =>
  cartLines(cart, foods).reduce((sum, line) => sum + line.price * line.quantity, 0);

export const formatPrice = (amount) => `Rs ${Number(amount || 0).toLocaleString("en-PK")}`;

export const filterFoods = (foods, { category = "All", search = "" } = {}) => {
  const term = search.trim().toLowerCase();
  return (foods || []).filter(
    (food) =>
      (category === "All" || food.category === category) &&
      (!term || food.name.toLowerCase().includes(term))
  );
};
