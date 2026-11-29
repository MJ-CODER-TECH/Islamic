import { post, get } from "./api";

/**
 * Authentication API
 *
 * Backend:
 *
 * POST /api/v1/auth/login
 * POST /api/v1/auth/refresh
 * POST /api/v1/auth/forgot-password
 * POST /api/v1/auth/logout
 * GET  /api/v1/auth/me
 */

export const authService = {
  login: ({ email, password }) =>
    post("/auth/login", {
      email,
      password,
    }),

  refresh: (refreshToken) =>
    post("/auth/refresh", {
      refreshToken,
    }),

  forgotPassword: (email) =>
    post("/auth/forgot-password", {
      email,
    }),

  logout: () => post("/auth/logout"),

  me: () => get("/auth/me"),
};

export default authService;
