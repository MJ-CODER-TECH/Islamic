import { allMedia, getMediaById } from "../data/media.js";

import { api, API_READY, localDelay } from "./api.js";

const unwrapData = (response) => {
  return response?.data ?? response;
};

// =========================================================
// NORMALIZE MEDIA
// Backend:
//   image -> photo (frontend)
//   video -> video
//   audio -> audio
// URL:
//   backend uses `url`
// =========================================================

const normalizeMedia = (item) => {
  if (!item) return null;

  const backendType = String(item.type || "").toLowerCase();

  return {
    ...item,

    // MongoDB ID
    id: item.id || item._id || null,

    // Backend `image` becomes frontend `photo`
    type: backendType === "image" ? "photo" : backendType,

    // Backend Media model uses `url`
    url:
      item.url ||
      item.fileUrl ||
      item.mediaUrl ||
      item.imageUrl ||
      item.videoUrl ||
      null,

    // Normalize date
    date: item.date || item.publishedAt || item.createdAt || null,

    // Normalize common fields
    title: item.title || "Media",

    description: item.description || "",

    category: item.category || "General",

    tags: Array.isArray(item.tags) ? item.tags : [],

    duration: item.duration ?? 0,

    thumbnail: item.thumbnail || null,

    mimeType: item.mimeType || "",
  };
};

// =========================================================
// NORMALIZE TYPE
//
// Public UI uses:
//   photo
//
// Backend uses:
//   image
// =========================================================

const normalizeType = (type) => {
  const value = String(type || "").toLowerCase();

  if (value === "photo" || value === "image") {
    return "image";
  }

  if (value === "video") {
    return "video";
  }

  if (value === "audio") {
    return "audio";
  }

  return "all";
};

// =========================================================
// NORMALIZE RESPONSE
// =========================================================

const normalizeResponseItems = (response) => {
  const data = unwrapData(response);

  if (Array.isArray(data)) {
    return data.map(normalizeMedia).filter(Boolean);
  }

  if (Array.isArray(data?.items)) {
    return data.items.map(normalizeMedia).filter(Boolean);
  }

  return [];
};

// =========================================================
// GET MEDIA
// =========================================================

export async function getMedia({
  type = "all",
  category = "All",
  search = "",
} = {}) {
  const backendType = normalizeType(type);

  // =======================================================
  // REAL BACKEND
  // =======================================================

  if (API_READY) {
    const params = new URLSearchParams();

    // IMPORTANT:
    // frontend photo -> backend image
    if (backendType !== "all") {
      params.set("type", backendType);
    }

    // Backend category is lowercase
    if (category && category !== "All") {
      params.set("category", String(category).toLowerCase());
    }

    // Backend CrudService text search
    if (search?.trim()) {
      params.set("search", search.trim());
    }

    const query = params.toString();

    const response = await api.get(
      query ? `/public/media?${query}` : "/public/media",
    );

    return normalizeResponseItems(response);
  }

  // =======================================================
  // LOCAL FALLBACK
  // =======================================================

  await localDelay(200);

  let result = [...allMedia];

  // Local fallback uses frontend terminology
  if (type !== "all") {
    const frontendType =
      String(type).toLowerCase() === "image"
        ? "photo"
        : String(type).toLowerCase();

    result = result.filter(
      (media) => String(media?.type || "").toLowerCase() === frontendType,
    );
  }

  if (category && category !== "All") {
    result = result.filter(
      (media) =>
        String(media?.category || "").toLowerCase() ===
        String(category).toLowerCase(),
    );
  }

  if (search?.trim()) {
    const q = search.trim().toLowerCase();

    result = result.filter((media) => {
      const title = String(media?.title || "").toLowerCase();

      const description = String(media?.description || "").toLowerCase();

      const tags = Array.isArray(media?.tags)
        ? media.tags.join(" ").toLowerCase()
        : "";

      return title.includes(q) || description.includes(q) || tags.includes(q);
    });
  }

  return result.map(normalizeMedia).filter(Boolean);
}

// =========================================================
// GET SINGLE MEDIA
// =========================================================

export async function getMediaItem(id) {
  if (!id) {
    return null;
  }

  // =======================================================
  // REAL BACKEND
  // =======================================================

  if (API_READY) {
    const response = await api.get(`/public/media/${id}`);

    return normalizeMedia(unwrapData(response));
  }

  // =======================================================
  // LOCAL FALLBACK
  // =======================================================

  await localDelay(100);

  return normalizeMedia(getMediaById(id));
}

// =========================================================
// PHOTOS
// =========================================================

export async function getPhotos(options = {}) {
  return getMedia({
    ...options,
    type: "photo",
  });
}

// =========================================================
// VIDEOS
// =========================================================

export async function getVideos(options = {}) {
  return getMedia({
    ...options,
    type: "video",
  });
}

// =========================================================
// AUDIO
// =========================================================

export async function getAudio(options = {}) {
  return getMedia({
    ...options,
    type: "audio",
  });
}
