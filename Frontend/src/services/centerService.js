import { centers, getCenterById, centerCities } from "../data/centers.js";

import { api, API_READY, localDelay } from "./api.js";

// =========================================================
// RESPONSE HELPERS
// =========================================================

const unwrapData = (response) => {
  return response?.data ?? response;
};

const normalizeCenter = (item) => {
  if (!item) return null;

  return {
    ...item,

    // MongoDB ID
    id: item.id || item._id || null,

    // Backend center fields
    name: item.name || item.title || "Center",

    city: item.city || "",

    address: item.address || "",

    phone: item.phone || "",

    email: item.email || "",

    // Backend may use different naming
    hours: item.hours || item.openingHours || item.operatingHours || "",

    services: Array.isArray(item.services) ? item.services : [],

    slug: item.slug || null,

    status: item.status || null,

    description: item.description || "",

    // Preserve coordinates if backend provides them
    latitude: item.latitude ?? item.lat ?? item.location?.latitude ?? null,

    longitude: item.longitude ?? item.lng ?? item.location?.longitude ?? null,
  };
};

const normalizeItems = (response) => {
  const data = unwrapData(response);

  if (Array.isArray(data)) {
    return data.map(normalizeCenter).filter(Boolean);
  }

  if (Array.isArray(data?.items)) {
    return data.items.map(normalizeCenter).filter(Boolean);
  }

  return [];
};

// =========================================================
// GET CENTERS
// =========================================================

export async function getCenters({ city = "All Cities", search = "" } = {}) {
  // =======================================================
  // REAL BACKEND
  // =======================================================

  if (API_READY) {
    const params = new URLSearchParams();

    if (city && city !== "All Cities") {
      params.set("city", city);
    }

    if (search?.trim()) {
      params.set("search", search.trim());
    }

    const query = params.toString();

    const response = await api.get(
      query ? `/public/centers?${query}` : "/public/centers",
    );

    return normalizeItems(response);
  }

  // =======================================================
  // LOCAL FALLBACK
  // =======================================================

  await localDelay(200);

  let result = [...centers];

  if (city && city !== "All Cities") {
    result = result.filter(
      (center) =>
        String(center?.city || "").toLowerCase() === String(city).toLowerCase(),
    );
  }

  if (search?.trim()) {
    const q = search.trim().toLowerCase();

    result = result.filter((center) => {
      const name = String(center?.name || "").toLowerCase();

      const centerCity = String(center?.city || "").toLowerCase();

      const address = String(center?.address || "").toLowerCase();

      const description = String(center?.description || "").toLowerCase();

      return (
        name.includes(q) ||
        centerCity.includes(q) ||
        address.includes(q) ||
        description.includes(q)
      );
    });
  }

  return result.map(normalizeCenter).filter(Boolean);
}

// =========================================================
// GET SINGLE CENTER
// =========================================================

export async function getCenter(id) {
  if (!id) {
    return null;
  }

  // =======================================================
  // REAL BACKEND
  // =======================================================

  if (API_READY) {
    const response = await api.get(`/public/centers/${id}`);

    return normalizeCenter(unwrapData(response));
  }

  // =======================================================
  // LOCAL FALLBACK
  // =======================================================

  await localDelay(100);

  return normalizeCenter(getCenterById(id));
}

// =========================================================
// GET CITIES
//
// There is NO /public/centers/cities endpoint in backend.
// So derive cities from the centers API.
// =========================================================

export async function getCities() {
  if (API_READY) {
    const response = await api.get("/public/centers");

    const items = normalizeItems(response);

    const cities = items
      .map((center) => String(center?.city || "").trim())
      .filter(Boolean);

    return [
      "All Cities",
      ...Array.from(new Set(cities)).sort((a, b) => a.localeCompare(b)),
    ];
  }

  // Local fallback
  await localDelay(50);

  const cities = Array.isArray(centerCities)
    ? centerCities
    : centers.map((center) => center?.city).filter(Boolean);

  return [
    "All Cities",
    ...Array.from(new Set(cities.filter(Boolean))).filter(
      (city) => city !== "All Cities",
    ),
  ];
}
