'use strict';

const BaseRepository = require('./base.repository');
const { QuranPdf, Surah, Ayah } = require('../models');

class QuranPdfRepository extends BaseRepository {
  constructor() {
    super(QuranPdf);
  }

  findActive(options = {}) {
    return this.findOne({ isActive: true }, { sort: { updatedAt: -1 }, ...options });
  }

  deactivateAll(excludeId, { session } = {}) {
    const filter = { isActive: true };
    if (excludeId) filter._id = { $ne: excludeId };
    return this.updateMany(filter, { $set: { isActive: false } }, { session });
  }
}

class SurahRepository extends BaseRepository {
  constructor() {
    super(Surah);
  }

  findByNumber(number, options = {}) {
    return this.findOne({ number }, options);
  }
}

class AyahRepository extends BaseRepository {
  constructor() {
    super(Ayah);
  }

  deleteBySurah(surahId, { session } = {}) {
    return this.deleteMany({ surahId }, { session });
  }

  countBySurah(surahId, extraFilter = {}) {
    return this.count({ surahId, ...extraFilter });
  }
}

module.exports = {
  quranPdfRepository: new QuranPdfRepository(),
  surahRepository: new SurahRepository(),
  ayahRepository: new AyahRepository(),
};
