import { http } from "./httpClient.js";

/** Every backend call the admin panel makes. Pages never use axios directly. */
const payload = (response) => response.data.data;

export const authApi = {
  login: (credentials) => http.post("/api/auth/loginadmin", credentials).then((res) => res.data),
};

export const dashboardApi = {
  stats: () => http.get("/api/admin/stats").then(payload),
};

export const foodApi = {
  list: () => http.get("/api/food/list").then((res) => res.data.food),
  add: (food) => http.post("/api/food/add", food).then((res) => res.data),
  update: (id, changes) => http.put(`/api/food/${id}`, changes).then(payload),
  remove: (id) => http.post("/api/food/remove", { id }).then((res) => res.data),
};

export const orderApi = {
  list: () => http.get("/api/order/list").then(payload),
  setStatus: (orderId, status) => http.post("/api/order/status", { orderId, status }).then(payload),
};

export const promoApi = {
  list: () => http.get("/api/promo/all").then(payload),
  types: () => http.get("/api/promo/types").then(payload),
  add: (promo) => http.post("/api/promo/add", promo).then(payload),
  update: (promoId, promo) => http.put("/api/promo/update", { promoId, ...promo }).then(payload),
  remove: (promoCode) => http.post("/api/promo/delete", { promoCode }).then((res) => res.data),
};
