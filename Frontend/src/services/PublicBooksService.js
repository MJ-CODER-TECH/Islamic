/**
 * PUBLIC website API (no login token). Uses fetch, so no extra
 * dependency is needed. If your public routes are different,
 * change ONLY this ENDPOINTS block.
 */
export const ENDPOINTS = {
  books: "/public/books",
  book: (slugOrId) => `/public/books/${encodeURIComponent(slugOrId)}`,
  categories: "/public/book-categories",
  chapters: "/public/book-chapters", // abhi backend me nahi hai, neeche dekho
  audio: "/public/book-audio", // abhi backend me nahi hai, neeche dekho
};
// Must include the version prefix, e.g. http://localhost:5000/api/v1
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(
  /\/+$/,
  "",
);

// ---------------------------------------------------------
// helpers
// ---------------------------------------------------------

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    // keeps the pages' err.response.status / err.response.data.message checks working
    this.response = { status, data: { message } };
  }
}

async function get(path, params) {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ).toString();

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}${query ? `?${query}` : ""}`,
      {
        headers: { Accept: "application/json" },
      },
    );
  } catch {
    throw new ApiError("Network error. Please check your connection.", 0);
  }

  let body = null;

  try {
    body = await response.json();
  } catch {
    // non-JSON response
  }

  if (!response.ok) {
    throw new ApiError(
      body?.message || `Request failed (${response.status})`,
      response.status,
    );
  }

  return body;
}

const unwrap = (body) => body?.data ?? body;

const toList = (body) => {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.items)) return body.items;
  return [];
};

/**
 * Turns whatever the backend stores into a URL the browser can load:
 * full URL, { url } object, relative path or Windows path.
 */
export const assetUrl = (value) => {
  if (!value) return null;

  const raw =
    typeof value === "string"
      ? value
      : value.url || value.secure_url || value.path || value.location || null;

  if (!raw) return null;
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;

  let origin = window.location.origin;

  try {
    origin = new URL(API_BASE_URL, window.location.origin).origin;
  } catch {
    // keep frontend origin
  }

  return `${origin}/${raw.replace(/\\/g, "/").replace(/^\/+/, "")}`;
};

export const getCover = (book) =>
  assetUrl(
    book?.coverUrl || book?.coverImage || book?.cover || book?.thumbnail,
  );

export const getPdf = (book) =>
  assetUrl(book?.pdfUrl || book?.pdf || book?.pdfFile);

export const getCategoryName = (book, categories = []) =>
  typeof book?.category === "object"
    ? book.category?.name
    : categories.find((c) => c._id === book?.category)?.name;

// ---------------------------------------------------------
// calls
// ---------------------------------------------------------

export const publicBooks = {
  async list(params = { limit: 50 }) {
    return toList(unwrap(await get(ENDPOINTS.books, params)));
  },

  async categories() {
    return toList(unwrap(await get(ENDPOINTS.categories, { limit:50 })));
  },

  async get(slugOrId) {
    return unwrap(await get(ENDPOINTS.book(slugOrId)));
  },

  // chapters / audio are optional: a failure must not break the page
  async chapters(bookId) {
    try {
      const rows = toList(
        unwrap(await get(ENDPOINTS.chapters, { book: bookId, limit: 200 })),
      );

      return rows.sort(
        (a, b) =>
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
          (a.chapterNumber ?? 0) - (b.chapterNumber ?? 0),
      );
    } catch {
      return [];
    }
  },

  async audio(bookId) {
    try {
      const rows = toList(
        unwrap(await get(ENDPOINTS.audio, { book: bookId, limit: 200 })),
      );

      return rows.sort(
        (a, b) =>
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
          (a.trackNumber ?? 0) - (b.trackNumber ?? 0),
      );
    } catch {
      return [];
    }
  },
};

export default publicBooks;
