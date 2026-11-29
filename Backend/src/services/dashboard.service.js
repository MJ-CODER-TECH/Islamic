'use strict';

const { buildSearchFilter } = require('../utils/query');
const repositories = require('../repositories');
const CrudService = require('./crud.service');

const PUBLIC_SELECT = `${CrudService.PUBLIC_EXCLUDE} -content -arabicContent -englishContent -description`;

class DashboardService {
  /** Aggregated counts for the admin dashboard. */
  async stats() {
    const r = repositories;
    const [
      content,
      news,
      lectures,
      events,
      media,
      announcements,
      centers,
      surahs,
      ayahs,
      admins,
      notifications,
    ] = await Promise.all([
      this.statusCounts(r.contentRepository),
      this.statusCounts(r.newsRepository),
      this.statusCounts(r.lectureRepository),
      this.statusCounts(r.eventRepository),
      this.statusCounts(r.mediaRepository),
      this.statusCounts(r.announcementRepository),
      r.centerRepository.count({}),
      r.surahRepository.count({}),
      r.ayahRepository.count({}),
      r.adminUserRepository.count({}),
      r.notificationRepository.count({}),
    ]);
    return {
      content,
      news,
      lectures,
      events,
      media,
      announcements,
      centers,
      surahs,
      ayahs,
      admins,
      notifications,
    };
  }

  async statusCounts(repository) {
    const [total, published, draft] = await Promise.all([
      repository.count({}),
      repository.count({ status: "published" }),
      repository.count({ status: "draft" }),
    ]);
    return { total, published, draft };
  }
  /**
   * Content created over time.
   * Supports: 7d, 30d, 90d, 1y
   */
  async contentOverTime(range = "30d") {
    const allowedRanges = {
      "7d": 7,
      "30d": 30,
      "90d": 90,
      "1y": 365,
    };

    const days = allowedRanges[range] || 30;

    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (days - 1));

    const r = repositories;

    const models = [
      r.contentRepository,
      r.newsRepository,
      r.lectureRepository,
      r.eventRepository,
      r.mediaRepository,
      r.announcementRepository,
    ];

    const results = await Promise.all(
      models.map((repository) =>
        repository.aggregate([
          {
            $match: {
              createdAt: { $gte: from },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                },
              },
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              date: "$_id",
              count: 1,
            },
          },
        ]),
      ),
    );

    const totals = new Map();

    results.flat().forEach((item) => {
      totals.set(item.date, (totals.get(item.date) || 0) + item.count);
    });

    const data = [];

    for (let i = 0; i < days; i += 1) {
      const date = new Date(from);
      date.setDate(from.getDate() + i);

      const key = date.toISOString().slice(0, 10);

      data.push({
        date: key,
        content: totals.get(key) || 0,
      });
    }

    return data;
  }

  /** Bounded cross-module public search, including Quran Surahs and Ayahs. */
  async publicSearch(q, { limit = 5 } = {}) {
    const term = typeof q === "string" ? q.trim().slice(0, 100) : "";

    const emptyResult = {
      content: [],
      news: [],
      lectures: [],
      events: [],
      media: [],
      centers: [],
      quran: {
        surahs: [],
        ayahs: [],
      },
    };

    if (!term) return emptyResult;

    const size = Math.min(Math.max(parseInt(limit, 10) || 5, 1), 10);
    const r = repositories;

    // Existing text-index-based search.
    const textFilter = buildSearchFilter(term, { mode: "text" });

    // Surah search: names, transliteration and number.
    const surahSearch = buildSearchFilter(term, {
      mode: "regex",
      fields: ["arabicName", "englishName", "transliteration"],
    });

    if (/^\d+$/.test(term)) {
      surahSearch.$or.push({ number: Number(term) });
    }

    // Ayah search: original Arabic, translation and transliteration.
    const ayahSearch = buildSearchFilter(term, {
      mode: "regex",
      fields: ["arabicText", "translation", "transliteration"],
    });

    const [
      content,
      news,
      lectures,
      events,
      media,
      centers,
      surahs,
      ayahs,
    ] = await Promise.all([
      r.contentRepository.find(
        { status: "published", ...textFilter },
        { select: PUBLIC_SELECT, limit: size },
      ),

      r.newsRepository.find(
        { status: "published", ...textFilter },
        { select: PUBLIC_SELECT, limit: size },
      ),

      r.lectureRepository.find(
        { status: "published", ...textFilter },
        { select: PUBLIC_SELECT, limit: size },
      ),

      r.eventRepository.find(
        { status: "published", ...textFilter },
        { select: PUBLIC_SELECT, limit: size },
      ),

      r.mediaRepository.find(
        { status: "published", ...textFilter },
        {
          select: `${PUBLIC_SELECT} -storageKey -storageProvider`,
          limit: size,
        },
      ),

      r.centerRepository.find(
        {
          status: "active",
          ...buildSearchFilter(term, {
            mode: "regex",
            fields: ["name", "city", "state"],
          }),
        },
        { select: PUBLIC_SELECT, limit: size },
      ),

      // Published Surahs only.
      r.surahRepository.find(
        {
          status: "published",
          ...surahSearch,
        },
        {
          select:
            "number arabicName englishName transliteration totalAyahs revelationType",
          sort: { number: 1 },
          limit: size,
          lean: true,
        },
      ),

      // Published Ayahs belonging to published Surahs only.
      r.ayahRepository.find(
        {
          status: "published",
          ...ayahSearch,
        },
        {
          select:
            "surahId ayahNumber arabicText translation transliteration",
          populate: {
            path: "surahId",
            select: "number arabicName englishName transliteration",
            match: { status: "published" },
          },
          sort: { surahId: 1, ayahNumber: 1 },
          limit: size,
          lean: true,
        },
      ),
    ]);

    // Populate match does not filter the original Ayah documents.
    const publishedAyahs = ayahs.filter((ayah) => ayah.surahId);

    return {
      content,
      news,
      lectures,
      events,
      media,
      centers,
      quran: {
        surahs,
        ayahs: publishedAyahs,
      },
    };
  }
}

module.exports = new DashboardService();
