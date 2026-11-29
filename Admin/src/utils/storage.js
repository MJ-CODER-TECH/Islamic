/**
 * Authentication storage.
 *
 * Access token:
 * - short-lived
 * - memory + remember-me storage
 *
 * Refresh token:
 * - required for automatic access-token renewal
 * - stored alongside the access token for the current browser session
 */

const ACCESS_KEY = "sdi_admin_token";
const REFRESH_KEY = "sdi_admin_refresh_token";
const USER_KEY = "sdi_admin_user";

let memoryAccessToken = null;
let memoryRefreshToken = null;

const getPersistentStorage = () => {
  const localAccess = localStorage.getItem(ACCESS_KEY);

  if (localAccess) {
    return localStorage;
  }

  const sessionAccess = sessionStorage.getItem(ACCESS_KEY);

  if (sessionAccess) {
    return sessionStorage;
  }

  return null;
};

export const tokenStorage = {
  get() {
    if (memoryAccessToken) {
      return memoryAccessToken;
    }

    memoryAccessToken =
      localStorage.getItem(ACCESS_KEY) ||
      sessionStorage.getItem(ACCESS_KEY) ||
      null;

    return memoryAccessToken;
  },

  getRefresh() {
    if (memoryRefreshToken) {
      return memoryRefreshToken;
    }

    memoryRefreshToken =
      localStorage.getItem(REFRESH_KEY) ||
      sessionStorage.getItem(REFRESH_KEY) ||
      null;

    return memoryRefreshToken;
  },

  set(accessToken, remember = false, refreshToken = null) {
    memoryAccessToken = accessToken || null;

    if (refreshToken !== null) {
      memoryRefreshToken = refreshToken || null;
    }

    const target = remember ? localStorage : sessionStorage;

    const other = remember ? sessionStorage : localStorage;

    // Remove old copies first so tokens never exist
    // in both storage locations.
    other.removeItem(ACCESS_KEY);
    other.removeItem(REFRESH_KEY);

    if (accessToken) {
      target.setItem(ACCESS_KEY, accessToken);
    }

    if (refreshToken) {
      target.setItem(REFRESH_KEY, refreshToken);
    }
  },

  update(accessToken, refreshToken = null) {
    memoryAccessToken = accessToken || null;

    if (refreshToken !== null) {
      memoryRefreshToken = refreshToken || null;
    }

    const storage = getPersistentStorage();

    if (!storage) {
      return;
    }

    if (accessToken) {
      storage.setItem(ACCESS_KEY, accessToken);
    }

    if (refreshToken !== null) {
      if (refreshToken) {
        storage.setItem(REFRESH_KEY, refreshToken);
      } else {
        storage.removeItem(REFRESH_KEY);
      }
    }
  },

  clear() {
    memoryAccessToken = null;
    memoryRefreshToken = null;

    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);

    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  },
};

export const userStorage = {
  get() {
    const raw =
      localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);

    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  set(user, remember = false) {
    const target = remember ? localStorage : sessionStorage;

    const other = remember ? sessionStorage : localStorage;

    other.removeItem(USER_KEY);

    target.setItem(USER_KEY, JSON.stringify(user));
  },

  clear() {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
  },
};
