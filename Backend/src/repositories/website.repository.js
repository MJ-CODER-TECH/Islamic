'use strict';

const BaseRepository = require('./base.repository');
const { WebsiteSection, AppSettings, Notification } = require('../models');

class WebsiteSectionRepository extends BaseRepository {
  constructor() {
    super(WebsiteSection);
  }

  findByKey(key, options = {}) {
    return this.findOne({ key }, options);
  }

  upsertByKey(key, data, updatedBy) {
    return this.model
      .findOneAndUpdate({ key }, { $set: { data, updatedBy } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true })
      .exec();
  }
}

class AppSettingsRepository extends BaseRepository {
  constructor() {
    super(AppSettings);
  }

  async getOrCreate() {
    let settings = await this.findOne({ key: 'default' });
    if (!settings) settings = await this.create({ key: 'default' });
    return settings;
  }
}

class NotificationRepository extends BaseRepository {
  constructor() {
    super(Notification);
  }

  /** Atomically claims a due scheduled notification so it is processed only once. */
  claimNextDue(now = new Date()) {
    return this.model
      .findOneAndUpdate(
        { status: 'scheduled', scheduledAt: { $lte: now } },
        { $set: { status: 'sending' } },
        { new: true, sort: { scheduledAt: 1 } }
      )
      .exec();
  }
}

module.exports = {
  websiteSectionRepository: new WebsiteSectionRepository(),
  appSettingsRepository: new AppSettingsRepository(),
  notificationRepository: new NotificationRepository(),
};
