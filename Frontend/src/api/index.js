import { http } from "./httpClient.js";

/**
 * API layer: every backend call the customer site makes lives here.
 * Components and the store call these functions and never touch axios or URLs
 * directly, so a change to the API is a change to this file only.
 */
const data = (response) => response.data;

export const authApi = {
  register: (details) => http.post("/api/auth/register", details).then(data),
  login: (credentials) => http.post("/api/auth/login", credentials).then(data),
  me: () => http.get("/api/auth/me").then((res) => res.data.user),
};

export const foodApi = {
  list: () => http.get("/api/food/list").then((res) => res.data.food),
};

export const cartApi = {
  get: () => http.post("/api/cart/get", {}).then((res) => res.data.cartData),
  add: (itemId) => http.post("/api/cart/add", { itemId }).then((res) => res.data.cartData),
  remove: (itemId) => http.post("/api/cart/remove", { itemId }).then((res) => res.data.cartData),
};

export const orderApi = {
  quote: (items, promoCode) =>
    http.post("/api/order/quote", { items, promoCode: promoCode || undefined }).then((res) => res.data.data),
  place: (order) => http.post("/api/order/place", order).then((res) => res.data.order),
  mine: () => http.post("/api/order/user", {}).then((res) => res.data.data),
  paymentMethods: () => http.get("/api/order/payment-methods").then((res) => res.data.data),
};
