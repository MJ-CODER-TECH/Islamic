import { get, post, put, del, upload } from "./api";

const SURAH_BASE = "/admin/quran/surahs";
const AYAH_BASE = "/admin/quran/ayahs";
const PDF_BASE = "/admin/quran/pdf";

/* ─────────────────────────────────────────────
   API RESPONSE HELPERS
───────────────────────────────────────────── */

/**
 * Axios response:
 * response.data
 *
 * API envelope:
 * {
 *   success: true,
 *   message: "...",
 *   data: [...],
 *   meta: {...}
 * }
 */
const unwrapData = (response) => response?.data ?? response;

/**
 * Extract paginated records from supported API formats.
 *
 * Supported:
 * 1. { data: [...], meta: {...} }
 * 2. { items: [...], meta: {...} }
 * 3. Direct array
 */
const extractPaginatedData = (response) => {
  const body = unwrapData(response);

  // API envelope with data array
  if (Array.isArray(body?.data)) {
    return {
      items: body.data,
      meta: body.meta ?? response?.meta ?? {},
    };
  }

  // API response with items array
  if (Array.isArray(body?.items)) {
    return {
      items: body.items,
      meta: body.meta ?? response?.meta ?? {},
    };
  }

  // Direct array response
  if (Array.isArray(body)) {
    return {
      items: body,
      meta: response?.meta ?? {},
    };
  }

  return {
    items: [],
    meta: body?.meta ?? {},
  };
};

/* ─────────────────────────────────────────────
   SURAH MAPPERS

   Frontend:
   revelation
   ayahCount

   Backend:
   revelationType
   totalAyahs
───────────────────────────────────────────── */

const mapSurahFromApi = (surah) => {
  if (!surah) return surah;

  return {
    ...surah,

    // MongoDB ID → frontend ID
    id: surah.id || surah._id,

    // Backend → Frontend
    revelation: surah.revelation ?? surah.revelationType ?? "Meccan",

    // Backend → Frontend
    ayahCount: surah.totalAyahs ?? surah.ayahCount ?? 0,
  };
};

const mapSurahToApi = (payload = {}) => {
  const data = { ...payload };

  // Frontend → Backend
  if (data.revelation !== undefined) {
    data.revelationType = data.revelation;
    delete data.revelation;
  }

  if (data.ayahCount !== undefined) {
    data.totalAyahs = Number(data.ayahCount);
    delete data.ayahCount;
  }

  // IDs should never be sent as editable fields
  delete data.id;
  delete data._id;

  return data;
};

/* ─────────────────────────────────────────────
   AYAH MAPPERS

   Frontend:
   number
   arabic

   Backend:
   ayahNumber
   arabicText
───────────────────────────────────────────── */

const mapAyahFromApi = (ayah) => {
  if (!ayah) return ayah;

  let surahId = ayah.surahId;

  // If backend populated surahId object
  if (surahId && typeof surahId === "object") {
    surahId = surahId.id || surahId._id;
  }

  return {
    ...ayah,

    // MongoDB ID → frontend ID
    id: ayah.id || ayah._id,

    // Backend → Frontend
    number: ayah.number ?? ayah.ayahNumber ?? "",

    arabic: ayah.arabic ?? ayah.arabicText ?? "",

    surahId,
  };
};

const mapAyahToApi = (payload = {}) => {
  const data = { ...payload };

  // Frontend → Backend
  if (data.number !== undefined) {
    data.ayahNumber = Number(data.number);
    delete data.number;
  }

  if (data.arabic !== undefined) {
    data.arabicText = data.arabic;
    delete data.arabic;
  }

  // IDs should never be sent as editable fields
  delete data.id;
  delete data._id;

  return data;
};

/* ─────────────────────────────────────────────
   PDF MAPPER
───────────────────────────────────────────── */

const mapPdfFromApi = (pdf) => {
  if (!pdf) return pdf;

  return {
    ...pdf,
    id: pdf.id || pdf._id,
  };
};

const mapPdfToApi = (payload = {}) => {
  const data = { ...payload };

  delete data.id;
  delete data._id;

  return data;
};

/* ─────────────────────────────────────────────
   QURAN SERVICE
───────────────────────────────────────────── */

export const quranService = {
  // ═══════════════════════════════════════════
  // SURAHS
  // ═══════════════════════════════════════════

  /**
   * Fetch all Surahs across every backend page.
   *
   * Backend example:
   * {
   *   success: true,
   *   data: [...],
   *   meta: {
   *     page: 1,
   *     limit: 100,
   *     total: 114,
   *     totalPages: 2
   *   }
   * }
   *
   * Returns a plain array for useResource().
   */
  listSurahs: async (params = {}) => {
    const requestedLimit = Number(params.limit) || 100;
    const allSurahs = [];

    let currentPage = Number(params.page) || 1;
    let totalPages = 1;

    do {
      const response = await get(SURAH_BASE, {
        params: {
          ...params,
          page: currentPage,
          limit: requestedLimit,
        },
      });

      const { items, meta } = extractPaginatedData(response);

      allSurahs.push(...items);

      const parsedTotalPages = Number(meta.totalPages);

      if (Number.isFinite(parsedTotalPages) && parsedTotalPages > 0) {
        totalPages = parsedTotalPages;
      } else {
        // Fallback if API does not provide totalPages
        totalPages =
          items.length >= requestedLimit ? currentPage + 1 : currentPage;
      }

      // Safety: stop if the API returns an empty page
      if (items.length === 0) {
        break;
      }

      currentPage += 1;
    } while (currentPage <= totalPages);

    // Map backend fields to frontend fields
    const mappedSurahs = allSurahs.map(mapSurahFromApi);

    // Remove duplicate records by MongoDB ID / Surah number
    const uniqueSurahs = [];
    const seen = new Set();

    for (const surah of mappedSurahs) {
      const key = surah.number ?? surah.id;

      if (key === undefined || key === null) {
        uniqueSurahs.push(surah);
        continue;
      }

      if (!seen.has(String(key))) {
        seen.add(String(key));
        uniqueSurahs.push(surah);
      }
    }

    // Quran order: Surah 1 → 114
    uniqueSurahs.sort((a, b) => Number(a.number) - Number(b.number));

    console.log(`[Quran] Surahs fetched: ${uniqueSurahs.length}`);

    return uniqueSurahs;
  },

  getSurah: async (id) => {
    const response = await get(`${SURAH_BASE}/${id}`);
    const data = unwrapData(response);

    return mapSurahFromApi(data?.data ?? data);
  },

  createSurah: async (payload) => {
    const apiPayload = mapSurahToApi(payload);

    const response = await post(SURAH_BASE, apiPayload);
    const data = unwrapData(response);

    return mapSurahFromApi(data?.data ?? data);
  },

  updateSurah: async (id, payload) => {
    const apiPayload = mapSurahToApi(payload);

    const response = await put(`${SURAH_BASE}/${id}`, apiPayload);

    const data = unwrapData(response);

    return mapSurahFromApi(data?.data ?? data);
  },

  deleteSurah: async (id) => {
    const response = await del(`${SURAH_BASE}/${id}`);

    return unwrapData(response);
  },

  // ═══════════════════════════════════════════
  // AYAHS
  // ═══════════════════════════════════════════

  listAyahs: async (surahId, params = {}) => {
    const response = await get(`${SURAH_BASE}/${surahId}/ayahs`, { params });

    const data = unwrapData(response);

    // Direct array response
    if (Array.isArray(data)) {
      return data.map(mapAyahFromApi);
    }

    // API envelope with data array
    if (Array.isArray(data?.data)) {
      return {
        ...data,
        data: data.data.map(mapAyahFromApi),
      };
    }

    // API response with items array
    if (Array.isArray(data?.items)) {
      return {
        ...data,
        items: data.items.map(mapAyahFromApi),
      };
    }

    return data;
  },

  getAyah: async (id) => {
    const response = await get(`${AYAH_BASE}/${id}`);
    const data = unwrapData(response);

    return mapAyahFromApi(data?.data ?? data);
  },

  createAyah: async (payload) => {
    const apiPayload = mapAyahToApi(payload);

    const response = await post(AYAH_BASE, apiPayload);
    const data = unwrapData(response);

    return mapAyahFromApi(data?.data ?? data);
  },

  updateAyah: async (id, payload) => {
    const apiPayload = mapAyahToApi(payload);

    const response = await put(`${AYAH_BASE}/${id}`, apiPayload);

    const data = unwrapData(response);

    return mapAyahFromApi(data?.data ?? data);
  },

  deleteAyah: async (id) => {
    const response = await del(`${AYAH_BASE}/${id}`);

    return unwrapData(response);
  },

  // ═══════════════════════════════════════════
  // QURAN PDF
  // ═══════════════════════════════════════════

  listPdfs: async (params = {}) => {
    const response = await get(PDF_BASE, { params });
    const data = unwrapData(response);

    if (Array.isArray(data)) {
      return data.map(mapPdfFromApi);
    }

    if (Array.isArray(data?.data)) {
      return {
        ...data,
        data: data.data.map(mapPdfFromApi),
      };
    }

    if (Array.isArray(data?.items)) {
      return {
        ...data,
        items: data.items.map(mapPdfFromApi),
      };
    }

    return data;
  },

  getPdf: async (id) => {
    const response = await get(`${PDF_BASE}/${id}`);
    const data = unwrapData(response);

    return mapPdfFromApi(data?.data ?? data);
  },

  /**
   * Upload the actual PDF binary.
   *
   * Backend:
   * POST /api/v1/admin/uploads/pdf
   * multipart field: file
   */
  uploadPdf: async (file, onProgress) => {
    if (!file) {
      throw new Error("Please select a PDF file.");
    }

    const formData = new FormData();
    formData.append("file", file);

    const response = await upload("/admin/uploads/pdf", formData, onProgress);

    return unwrapData(response);
  },

  /**
   * Create Quran PDF metadata after the binary upload succeeds.
   */
  createPdf: async (payload) => {
    const response = await post(PDF_BASE, mapPdfToApi(payload));

    const data = unwrapData(response);

    return mapPdfFromApi(data?.data ?? data);
  },

  updatePdf: async (id, payload) => {
    const response = await put(`${PDF_BASE}/${id}`, mapPdfToApi(payload));

    const data = unwrapData(response);

    return mapPdfFromApi(data?.data ?? data);
  },

  deletePdf: async (id) => {
    const response = await del(`${PDF_BASE}/${id}`);

    return unwrapData(response);
  },
};

export default quranService;
