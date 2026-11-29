// Quran service.
//
// Backend endpoints:
//   GET /api/v1/quran/pdf
//   GET /api/v1/quran/surahs
//   GET /api/v1/quran/surahs/:id
//   GET /api/v1/quran/surahs/:id/ayahs
//
// api.js already contains the /api/v1 base URL.

import { surahs, getSurahById, sampleVerses } from "../data/quran.js";

import { api, API_READY, localDelay } from "./api.js";
import { fetchAllPages } from "../utils/fetchAllPages.js";

/* ============================================================
   Helpers
   ============================================================ */

const unwrapData = (response) => {
  return response?.data ?? response;
};

const normalizeSurahId = (id) => {
  const value = Number(id);

  if (!Number.isInteger(value) || value < 1) {
    return null;
  }

  return value;
};

/*
 * Build "?page=1&limit=100" from params.
 * Written into the URL directly so it works no matter how
 * api.get() handles its second argument.
 */
const withQuery = (path, params) => {
  const query = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const text = query.toString();

  return text ? `${path}?${text}` : path;
};

/*
 * Local/sample data has no pagination: give everything on
 * page 1 and nothing after that.
 */
const isLaterPage = (params) => Number(params?.page) > 1;

/* ============================================================
   Get Surahs
   - getSurahs({ page, limit }) → one page (used by fetchAllPages)
   - getSurahs()                → ALL surahs (all pages)
   ============================================================ */

async function getSurahsPage(params) {
  if (API_READY) {
    const response = await api.get(withQuery("/quran/surahs", params));

    return unwrapData(response) || [];
  }

  await localDelay(150);

  return isLaterPage(params) ? [] : surahs;
}

export async function getSurahs(params) {
  if (params) {
    return getSurahsPage(params);
  }

  return fetchAllPages((pageParams) => getSurahsPage(pageParams));
}

/* ============================================================
   Get single Surah
   ============================================================ */

export async function getSurah(id) {
  const surahId = normalizeSurahId(id);

  if (!surahId) {
    return null;
  }

  if (API_READY) {
    const response = await api.get(`/quran/surahs/${surahId}`);

    return unwrapData(response) || null;
  }

  await localDelay(150);

  return getSurahById(surahId);
}

/* ============================================================
   Get Ayahs
   - getVerses(id, { page, limit }) → one page (used by fetchAllPages)
   - getVerses(id)                  → ALL ayahs (all pages)
   ============================================================ */

async function getVersesPage(id, params) {
  if (API_READY) {
    const response = await api.get(
      withQuery(`/quran/surahs/${id}/ayahs`, params),
    );

    return unwrapData(response) || [];
  }

  await localDelay(100);

  return isLaterPage(params) ? [] : sampleVerses[id] || [];
}

export async function getVerses(surahId, params) {
  const id = normalizeSurahId(surahId);

  if (!id) {
    return [];
  }

  if (params) {
    return getVersesPage(id, params);
  }

  return fetchAllPages((pageParams) => getVersesPage(id, pageParams));
}

/* ============================================================
   Alias — Backend calls them Ayahs
   ============================================================ */

export async function getAyahs(surahId, params) {
  return getVerses(surahId, params);
}

/* ============================================================
   Search Surahs
   ============================================================ */

export async function searchSurahs(query) {
  const all = await getSurahs();

  const q = String(query || "")
    .trim()
    .toLowerCase();

  if (!q) {
    return all;
  }

  return all.filter((surah) => {
    const name = String(surah?.name || "").toLowerCase();

    const englishName = String(surah?.englishName || "").toLowerCase();

    const arabicName = String(surah?.arabicName || "");

    const number = String(surah?.number || "");

    return (
      name.includes(q) ||
      englishName.includes(q) ||
      arabicName.includes(q) ||
      number === q
    );
  });
}

/* ============================================================
   Get Quran PDF
   ============================================================ */

export async function getQuranPdf() {
  if (!API_READY) {
    return null;
  }

  const response = await api.get("/quran/pdf");

  return unwrapData(response) || null;
}
