import axios from "axios";

const TOKEN_KEY = "foodify_token";

/** The only module that knows where the session token is kept. */
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY) || "",
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/**
 * One configured HTTP client for the whole app. In production the site and the
 * API share an origin, so the base URL is empty; in development Vite proxies
 * /api to the backend (see vite.config.js).
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || "",
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errorMessage = (error, fallback = "Something went wrong") =>
  error?.response?.data?.message || fallback;

export const isUnauthorized = (error) => error?.response?.status === 401;
