// ─────────────────────────────────────────────────────────────
// Centralized API client.
//
// When a backend becomes available, set VITE_API_BASE_URL in the
// environment (see .env.example). Service modules will then call
// `api.get(...)` instead of reading local placeholder data.
// ─────────────────────────────────────────────────────────────

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
export const API_READY = Boolean(API_BASE_URL);

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  if (!response.ok) {
    const message = `Request failed (${response.status})`;
    throw new Error(message);
  }

  return response.json();
}

export const api = {
  get: (path, options) => request(path, { method: 'GET', ...options }),
  post: (path, body, options) =>
    request(path, { method: 'POST', body: JSON.stringify(body), ...options }),
  put: (path, body, options) =>
    request(path, { method: 'PUT', body: JSON.stringify(body), ...options }),
  del: (path, options) => request(path, { method: 'DELETE', ...options }),
};

// Small simulated latency so loading states are visible during
// local development. Remove when wiring real endpoints.
export function localDelay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
