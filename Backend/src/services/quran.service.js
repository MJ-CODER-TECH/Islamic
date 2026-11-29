"use strict";

const ApiError = require("../utils/ApiError");
const pick = require("../utils/pick");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");
const {
  buildFilter,
  parseSort,
  buildSearchFilter,
  isValidObjectId,
} = require("../utils/query");
const { runInTransaction } = require("../utils/transaction");
const { stripHtml } = require("../utils/sanitize");

const auditService = require("./audit.service");

const {
  quranPdfRepository,
  surahRepository,
  ayahRepository,
} = require("../repositories/quran.repository");

const {
  QURAN_STATUS_VALUES,
  REVELATION_TYPES,
} = require("../constants/statuses");

const { AUDIT_ACTIONS, MODULES } = require("../constants/audit");

// ============================================================
// Fields
// ============================================================

const PDF_FIELDS = [
  "title",
  "description",
  "version",
  "fileUrl",
  "fileSize",
  "mimeType",
  "checksum",
  "storageKey",
  "isActive",
];

const SURAH_FIELDS = [
  "number",
  "arabicName",
  "transliteration",
  "englishName",
  "revelationType",
  "totalAyahs",
  "order",
  "status",
  "metadata",
  "audio",
];

/*
 * Quran Ayah content + recitation timing metadata.
 *
 * IMPORTANT:
 *
 * Audio is stored once at Surah level:
 *
 *   Surah.audio
 *
 * An Ayah never stores its own MP3 URL.
 *
 * startTime / endTime:
 *   Ayah boundaries inside the complete Surah audio.
 *
 * words:
 *   Word-level timing data pointing into that same Surah audio.
 */
const AYAH_FIELDS = [
  "surahId",
  "ayahNumber",
  "arabicText",
  "translation",
  "transliteration",
  "startTime",
  "endTime",
  "status",
  "words",
];

const PUBLIC_SELECT = "-createdBy -updatedBy -uploadedBy";

const POPULATE = [
  {
    path: "createdBy",
    select: "name email",
  },
  {
    path: "updatedBy",
    select: "name email",
  },
];

// ============================================================
// Service
// ============================================================

class QuranService {
  audit(admin, action, resourceId, description, ctx, metadata) {
    return auditService.record({
      admin,
      action,
      module: MODULES.QURAN,
      resourceId,
      description,
      metadata,
      ctx,
    });
  }

  // ==========================================================
  // Quran PDF
  // ==========================================================

  async listPdfs(query = {}) {
    const { page, limit } = parsePagination(query);

    const filter = buildFilter(query, {
      isActive: {
        type: "boolean",
      },
    });

    const sort = parseSort(
      query.sort,
      ["createdAt", "updatedAt", "version", "title"],
      {
        createdAt: -1,
      },
    );

    const { items, total } = await quranPdfRepository.paginate(filter, {
      page,
      limit,
      sort,
      populate: {
        path: "uploadedBy",
        select: "name email",
      },
    });

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getPdf(id) {
    const pdf = await quranPdfRepository.findById(id, {
      populate: {
        path: "uploadedBy",
        select: "name email",
      },
    });

    if (!pdf) {
      throw ApiError.notFound("Quran PDF not found");
    }

    return pdf;
  }

  async createPdf(input, admin, ctx) {
    const data = pick(input, PDF_FIELDS);

    const pdf = await runInTransaction(async (session) => {
      if (data.isActive) {
        await quranPdfRepository.deactivateAll(null, { session });
      }

      return quranPdfRepository.create(
        {
          ...data,
          uploadedBy: admin._id,
          updatedBy: admin._id,
        },
        { session },
      );
    });

    await this.audit(
      admin,
      AUDIT_ACTIONS.CREATE,
      pdf._id,
      `Quran PDF "${pdf.title}" (v${pdf.version}) created`,
      ctx,
      {
        isActive: pdf.isActive,
      },
    );

    return pdf;
  }

  async updatePdf(id, input, admin, ctx) {
    const pdf = await quranPdfRepository.findById(id);

    if (!pdf) {
      throw ApiError.notFound("Quran PDF not found");
    }

    const data = pick(input, PDF_FIELDS);

    await runInTransaction(async (session) => {
      if (data.isActive === true) {
        await quranPdfRepository.deactivateAll(pdf._id, { session });
      }

      Object.assign(pdf, data);

      pdf.updatedBy = admin._id;

      await quranPdfRepository.save(pdf, { session });
    });

    await this.audit(
      admin,
      AUDIT_ACTIONS.UPDATE,
      pdf._id,
      `Quran PDF "${pdf.title}" updated`,
      ctx,
      {
        fields: Object.keys(data),
      },
    );

    return pdf;
  }

  async deletePdf(id, admin, ctx) {
    const pdf = await quranPdfRepository.findById(id);

    if (!pdf) {
      throw ApiError.notFound("Quran PDF not found");
    }

    await quranPdfRepository.deleteById(id);

    await this.audit(
      admin,
      AUDIT_ACTIONS.DELETE,
      pdf._id,
      `Quran PDF "${pdf.title}" deleted`,
      ctx,
    );

    return pdf;
  }

  /**
   * Public/mobile:
   * Single approved Quran PDF.
   */
  async getActivePdf() {
    const pdf = await quranPdfRepository.findActive({
      select: PUBLIC_SELECT,
    });

    if (!pdf) {
      throw ApiError.notFound("No active Quran PDF is available");
    }

    return pdf;
  }

  // ==========================================================
  // Surahs
  // ==========================================================

  async listSurahs(query = {}, { publicOnly = false } = {}) {
    const { page, limit } = parsePagination(query, {
      defaultLimit: 100,
      maxLimit: 114,
    });

    const filter = buildFilter(query, {
      ...(publicOnly
        ? {}
        : {
            status: {
              type: "enum",
              values: QURAN_STATUS_VALUES,
            },
          }),

      revelationType: {
        type: "enum",
        values: REVELATION_TYPES,
      },
    });

    if (publicOnly) {
      filter.status = "published";
    }

    const search = buildSearchFilter(query.q, {
      mode: "regex",
      fields: ["arabicName", "transliteration", "englishName"],
    });

    if (search) {
      Object.assign(filter, search);
    }

    const sort = parseSort(
      query.sort,
      ["number", "order", "totalAyahs", "createdAt"],
      {
        order: 1,
        number: 1,
      },
    );

    const { items, total } = await surahRepository.paginate(filter, {
      page,
      limit,
      sort,
      select: publicOnly ? PUBLIC_SELECT : undefined,
      populate: publicOnly ? undefined : POPULATE,
    });

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  /**
   * Accepts:
   * - Surah ObjectId
   * - Surah number 1-114
   */
  async resolveSurah(idOrNumber, { publicOnly = false } = {}) {
    const filter = /^\d{1,3}$/.test(String(idOrNumber))
      ? {
          number: Number(idOrNumber),
        }
      : isValidObjectId(String(idOrNumber))
        ? {
            _id: idOrNumber,
          }
        : null;

    if (!filter) {
      throw ApiError.badRequest("Invalid surah identifier");
    }

    if (publicOnly) {
      filter.status = "published";
    }

    const surah = await surahRepository.findOne(filter, {
      select: publicOnly ? PUBLIC_SELECT : undefined,

      populate: publicOnly ? undefined : POPULATE,
    });

    if (!surah) {
      throw ApiError.notFound("Surah not found");
    }

    return surah;
  }

  async getSurah(idOrNumber, options) {
    const surah = await this.resolveSurah(idOrNumber, options);

    const ayahCount = await ayahRepository.countBySurah(
      surah._id,
      options && options.publicOnly
        ? {
            status: "published",
          }
        : {},
    );

    return {
      ...surah.toJSON(),
      ayahCount,
    };
  }

  async createSurah(input, admin, ctx) {
    const data = this.sanitizeSurah(pick(input, SURAH_FIELDS));

    this.normalizeSurahAudio(data);

    if (
      await surahRepository.exists({
        number: data.number,
      })
    ) {
      throw ApiError.conflict(`Surah number ${data.number} already exists`, [
        {
          field: "number",
          message: "number already exists",
        },
      ]);
    }

    const surah = await surahRepository.create({
      ...data,
      createdBy: admin._id,
      updatedBy: admin._id,
    });

    await this.audit(
      admin,
      AUDIT_ACTIONS.CREATE,
      surah._id,
      `Surah ${surah.number} (${surah.transliteration}) created`,
      ctx,
    );

    return surah;
  }

  async updateSurah(id, input, admin, ctx) {
    const surah = await surahRepository.findById(id);

    if (!surah) {
      throw ApiError.notFound("Surah not found");
    }

    const data = this.sanitizeSurah(pick(input, SURAH_FIELDS));

    this.normalizeSurahAudio(data);

    if (
      data.number !== undefined &&
      data.number !== surah.number &&
      (await surahRepository.exists({
        number: data.number,
        _id: {
          $ne: surah._id,
        },
      }))
    ) {
      throw ApiError.conflict(`Surah number ${data.number} already exists`, [
        {
          field: "number",
          message: "number already exists",
        },
      ]);
    }

    Object.assign(surah, data);

    surah.updatedBy = admin._id;

    await surahRepository.save(surah);

    await this.audit(
      admin,
      AUDIT_ACTIONS.UPDATE,
      surah._id,
      `Surah ${surah.number} updated`,
      ctx,
      {
        fields: Object.keys(data),
      },
    );

    return surah;
  }

  async deleteSurah(id, admin, ctx) {
    const surah = await surahRepository.findById(id);

    if (!surah) {
      throw ApiError.notFound("Surah not found");
    }

    // Surah + its ayahs must be removed together.
    await runInTransaction(async (session) => {
      await ayahRepository.deleteBySurah(surah._id, { session });

      await surahRepository.deleteById(surah._id, { session });
    });

    await this.audit(
      admin,
      AUDIT_ACTIONS.DELETE,
      surah._id,
      `Surah ${surah.number} and its ayahs deleted`,
      ctx,
    );

    return surah;
  }

  sanitizeSurah(data) {
    for (const field of ["arabicName", "transliteration", "englishName"]) {
      if (typeof data[field] === "string") {
        data[field] = stripHtml(data[field]);
      }
    }

    return data;
  }

  // ==========================================================
  // Surah audio normalization
  // ==========================================================

  normalizeSurahAudio(data) {
    if (data.audio === undefined) {
      return data;
    }

    if (data.audio === null || data.audio === "") {
      data.audio = {
        url: null,
        storageKey: null,
        duration: null,
        reciter: null,
      };

      return data;
    }

    if (typeof data.audio !== "object" || Array.isArray(data.audio)) {
      throw ApiError.unprocessable("Validation failed", [
        {
          field: "audio",
          message: "audio must be an object",
        },
      ]);
    }

    const audio = data.audio;

    const url = typeof audio.url === "string" ? audio.url.trim() : null;

    const storageKey =
      typeof audio.storageKey === "string" ? audio.storageKey.trim() : null;

    const reciter =
      typeof audio.reciter === "string"
        ? stripHtml(audio.reciter.trim())
        : null;

    let duration = null;

    if (
      audio.duration !== undefined &&
      audio.duration !== null &&
      audio.duration !== ""
    ) {
      const parsedDuration = Number(audio.duration);

      if (!Number.isFinite(parsedDuration) || parsedDuration < 0) {
        throw ApiError.unprocessable("Validation failed", [
          {
            field: "audio.duration",
            message: "audio.duration must be a non-negative number",
          },
        ]);
      }

      duration = parsedDuration;
    }

    data.audio = {
      url: url || null,
      storageKey: storageKey || null,
      duration,
      reciter: reciter || null,
    };

    return data;
  }

  // ==========================================================
  // Ayahs
  // ==========================================================

  async listAyahs(surahIdOrNumber, query = {}, { publicOnly = false } = {}) {
    const surah = await this.resolveSurah(surahIdOrNumber, {
      publicOnly,
    });

    const { page, limit } = parsePagination(query, {
      defaultLimit: 50,
      maxLimit: 100,
    });

    const filter = {
      surahId: surah._id,

      ...buildFilter(
        query,
        publicOnly
          ? {}
          : {
              status: {
                type: "enum",
                values: QURAN_STATUS_VALUES,
              },
            },
      ),
    };

    if (publicOnly) {
      filter.status = "published";
    }

    const { items, total } = await ayahRepository.paginate(filter, {
      page,
      limit,
      sort: {
        ayahNumber: 1,
      },
      select: publicOnly ? PUBLIC_SELECT : undefined,
    });

    return {
      items,

      meta: {
        ...buildPaginationMeta(page, limit, total),

        surah: {
          _id: surah._id,
          number: surah.number,
          transliteration: surah.transliteration,
          totalAyahs: surah.totalAyahs,
        },
      },
    };
  }

  async getAyah(id) {
    const ayah = await ayahRepository.findById(id, {
      populate: [
        {
          path: "surahId",
          select: "number transliteration arabicName",
        },
      ],
    });

    if (!ayah) {
      throw ApiError.notFound("Ayah not found");
    }

    return ayah;
  }

  // ==========================================================
  // Create Ayah
  // ==========================================================

  async createAyah(input, admin, ctx) {
    const data = this.sanitizeAyah(pick(input, AYAH_FIELDS));

    // ----------------------------------------
    // Validate Surah
    // ----------------------------------------

    const surah = await surahRepository.findById(data.surahId);

    if (!surah) {
      throw ApiError.unprocessable("Validation failed", [
        {
          field: "surahId",
          message: "Surah does not exist",
        },
      ]);
    }

    // ----------------------------------------
    // Validate Ayah number
    // ----------------------------------------

    if (data.ayahNumber > surah.totalAyahs) {
      throw ApiError.unprocessable("Validation failed", [
        {
          field: "ayahNumber",
          message: `ayahNumber cannot exceed ${surah.totalAyahs}`,
        },
      ]);
    }

    if (
      await ayahRepository.exists({
        surahId: surah._id,
        ayahNumber: data.ayahNumber,
      })
    ) {
      throw ApiError.conflict(
        `Ayah ${data.ayahNumber} already exists for surah ${surah.number}`,
        [
          {
            field: "ayahNumber",
            message: "ayah already exists",
          },
        ],
      );
    }

    // ----------------------------------------
    // Normalize timing metadata
    // ----------------------------------------

    this.normalizeAyahTiming(data);

    // ----------------------------------------
    // Create
    // ----------------------------------------

    const ayah = await ayahRepository.create({
      ...data,
      createdBy: admin._id,
      updatedBy: admin._id,
    });

    await this.audit(
      admin,
      AUDIT_ACTIONS.CREATE,
      ayah._id,
      `Ayah ${surah.number}:${ayah.ayahNumber} created`,
      ctx,
      {
        hasTiming:
          Number.isFinite(ayah.startTime) && Number.isFinite(ayah.endTime),

        hasWordTimings: Array.isArray(ayah.words) && ayah.words.length > 0,
      },
    );

    return ayah;
  }

  // ==========================================================
  // Update Ayah
  // ==========================================================

  async updateAyah(id, input, admin, ctx) {
    const ayah = await ayahRepository.findById(id);

    if (!ayah) {
      throw ApiError.notFound("Ayah not found");
    }

    const data = this.sanitizeAyah(pick(input, AYAH_FIELDS));

    // Ayahs cannot be moved between Surahs.
    delete data.surahId;

    // ----------------------------------------
    // Validate Ayah number
    // ----------------------------------------

    if (data.ayahNumber !== undefined && data.ayahNumber !== ayah.ayahNumber) {
      const surah = await surahRepository.findById(ayah.surahId);

      if (surah && data.ayahNumber > surah.totalAyahs) {
        throw ApiError.unprocessable("Validation failed", [
          {
            field: "ayahNumber",
            message: `ayahNumber cannot exceed ${surah.totalAyahs}`,
          },
        ]);
      }

      if (
        await ayahRepository.exists({
          surahId: ayah.surahId,
          ayahNumber: data.ayahNumber,
          _id: {
            $ne: ayah._id,
          },
        })
      ) {
        throw ApiError.conflict("Ayah number already exists for this surah", [
          {
            field: "ayahNumber",
            message: "ayah already exists",
          },
        ]);
      }
    }

    // ----------------------------------------
    // Normalize timing metadata
    // ----------------------------------------

    this.normalizeAyahTiming(data);

    // ----------------------------------------
    // Update
    // ----------------------------------------

    Object.assign(ayah, data);

    ayah.updatedBy = admin._id;

    await ayahRepository.save(ayah);

    await this.audit(
      admin,
      AUDIT_ACTIONS.UPDATE,
      ayah._id,
      `Ayah ${ayah.ayahNumber} updated`,
      ctx,
      {
        fields: Object.keys(data),

        hasTiming:
          Number.isFinite(ayah.startTime) && Number.isFinite(ayah.endTime),

        hasWordTimings: Array.isArray(ayah.words) && ayah.words.length > 0,
      },
    );

    return ayah;
  }

  // ==========================================================
  // Delete Ayah
  // ==========================================================

  async deleteAyah(id, admin, ctx) {
    const ayah = await ayahRepository.findById(id);

    if (!ayah) {
      throw ApiError.notFound("Ayah not found");
    }

    await ayahRepository.deleteById(ayah._id);

    await this.audit(
      admin,
      AUDIT_ACTIONS.DELETE,
      ayah._id,
      `Ayah ${ayah.ayahNumber} deleted`,
      ctx,
    );

    return ayah;
  }

  // ==========================================================
  // Sanitization
  // ==========================================================

  sanitizeAyah(data) {
    for (const field of ["arabicText", "translation", "transliteration"]) {
      if (typeof data[field] === "string") {
        data[field] = stripHtml(data[field]);
      }
    }

    return data;
  }

  // ==========================================================
  // Ayah timing normalization
  // ==========================================================

  normalizeAyahTiming(data) {
    if (data.startTime !== undefined) {
      const startTime = Number(data.startTime);

      if (!Number.isFinite(startTime) || startTime < 0) {
        throw ApiError.unprocessable("Validation failed", [
          {
            field: "startTime",
            message: "startTime must be a non-negative number",
          },
        ]);
      }

      data.startTime = startTime;
    }

    if (data.endTime !== undefined) {
      const endTime = Number(data.endTime);

      if (!Number.isFinite(endTime) || endTime < 0) {
        throw ApiError.unprocessable("Validation failed", [
          {
            field: "endTime",
            message: "endTime must be a non-negative number",
          },
        ]);
      }

      data.endTime = endTime;
    }

    if (
      data.startTime !== undefined &&
      data.endTime !== undefined &&
      data.endTime <= data.startTime
    ) {
      throw ApiError.unprocessable("Validation failed", [
        {
          field: "endTime",
          message: "endTime must be greater than startTime",
        },
      ]);
    }

    // ----------------------------------------
    // Word timings
    // ----------------------------------------

    if (data.words !== undefined) {
      if (!Array.isArray(data.words)) {
        data.words = [];
      } else {
        data.words = data.words
          .map((word, index) => {
            const position = Number(word?.position);

            const startTime = Number(word?.startTime ?? word?.start ?? 0);

            const endTime = Number(word?.endTime ?? word?.end ?? 0);

            return {
              position:
                Number.isInteger(position) && position > 0
                  ? position
                  : index + 1,

              text:
                typeof word?.text === "string"
                  ? stripHtml(word.text.trim())
                  : "",

              startTime:
                Number.isFinite(startTime) && startTime >= 0 ? startTime : 0,

              endTime: Number.isFinite(endTime) && endTime >= 0 ? endTime : 0,
            };
          })
          .filter((word) => word.text)
          .sort((a, b) => a.position - b.position);
      }
    }

    return data;
  }
}

module.exports = new QuranService();