import axios from "axios";
import { tokenStorage } from "../utils/storage";

/**
 * Central Axios instance.
 * The base URL comes from the public environment variable only — never hard-code
 * hosts and never place secrets in the frontend.
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

/* -------------------------- request interceptor -------------------------- */
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ------------------------- centralized error shape ------------------------ */
export class ApiError extends Error {
  constructor(message, { status = 0, code = "UNKNOWN", details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const unauthorizedHandlers = new Set();
export const onUnauthorized = (fn) => {
  unauthorizedHandlers.add(fn);
  return () => unauthorizedHandlers.delete(fn);
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status ?? 0;
    const data = error?.response?.data;
    const message =
      data?.message ||
      (status === 0 ? "Network error. Please check your connection." : "Something went wrong.");

    if (status === 401) unauthorizedHandlers.forEach((fn) => fn());

    return Promise.reject(new ApiError(message, { status, code: data?.code, details: data?.errors }));
  }
);

/* ------------------------------- helpers --------------------------------- */
export const get = (url, config) => api.get(url, config).then((r) => r.data);
export const post = (url, body, config) => api.post(url, body, config).then((r) => r.data);
export const put = (url, body, config) => api.put(url, body, config).then((r) => r.data);
export const patch = (url, body, config) => api.patch(url, body, config).then((r) => r.data);
export const del = (url, config) => api.delete(url, config).then((r) => r.data);

/**
 * Multipart helper for the reusable upload component.
 * onProgress receives 0-100.
 */
export const upload = (url, formData, onProgress) =>
  api
    .post(url, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
      },
    })
    .then((r) => r.data);

/**
 * mockRequest — used across the app while the backend does not exist yet.
 * Every service method calls the real endpoint first when
 * VITE_API_BASE_URL is configured with a live backend; otherwise the
 * placeholder resolver is returned so the UI stays fully functional.
 */
export const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

export function mockRequest(data, delay = 450) {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), delay));
}

/**
 * withFallback: attempt a live API call, fall back to placeholder data when the
 * backend is not connected yet. Remove the fallback once the API is live.
 */
export async function withFallback(requestFn, fallbackData, delay = 450) {
  if (USE_MOCK) return mockRequest(fallbackData, delay);
  try {
    return await requestFn();
  } catch (error) {
    if (import.meta.env.DEV) console.warn("[api] falling back to placeholder data:", error.message);
    return mockRequest(fallbackData, 0);
  }
}

export default api;
