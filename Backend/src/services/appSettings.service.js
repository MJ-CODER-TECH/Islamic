'use strict';

const pick = require('../utils/pick');
const { stripHtml, deepStripHtml } = require('../utils/sanitize');
const auditService = require('./audit.service');
const { appSettingsRepository } = require('../repositories/website.repository');
const { contentRepository, lectureRepository, eventRepository, newsRepository, centerRepository } = require('../repositories/content.repositories');
const announcementService = require('./announcement.service');
const { AUDIT_ACTIONS, MODULES } = require('../constants/audit');

const FIELDS = ['homeSections', 'featuredContent', 'featuredLectures', 'featuredEvents', 'banners', 'latestVersion', 'minimumSupportedVersion', 'forceUpdate', 'maintenanceMode', 'maintenanceMessage', 'playStoreUrl', 'appStoreUrl'];
const PUBLIC_ITEM_SELECT = '-createdBy -updatedBy -content -arabicContent -englishContent';

class AppSettingsService {
  async get() {
    return appSettingsRepository.getOrCreate();
  }

  async update(input, admin, ctx) {
    const settings = await appSettingsRepository.getOrCreate();
    const data = pick(input, FIELDS);
    if (data.maintenanceMessage) data.maintenanceMessage = stripHtml(data.maintenanceMessage);
    if (data.homeSections) data.homeSections = deepStripHtml(data.homeSections);
    if (data.banners) data.banners = deepStripHtml(data.banners);
    Object.assign(settings, data);
    settings.updatedBy = admin._id;
    await appSettingsRepository.save(settings);
    await auditService.record({ admin, action: AUDIT_ACTIONS.SETTINGS_CHANGE, module: MODULES.APP, resourceId: settings._id, description: 'Mobile app settings updated', metadata: { fields: Object.keys(data) }, ctx });
    return settings;
  }

  /** Public payload for the mobile app (no internal references). */
  async getPublic() {
    const settings = await appSettingsRepository.getOrCreate();
    const json = settings.toJSON();
    delete json.updatedBy;
    delete json.featuredContent;
    delete json.featuredLectures;
    delete json.featuredEvents;
    json.banners = this.activeBanners(json.banners);
    json.homeSections = (json.homeSections || []).filter((s) => s.enabled).sort((a, b) => a.order - b.order);
    return json;
  }

  activeBanners(banners = []) {
    const now = Date.now();
    return banners
      .filter((b) => b.isActive !== false)
      .filter((b) => !b.startAt || new Date(b.startAt).getTime() <= now)
      .filter((b) => !b.endAt || new Date(b.endAt).getTime() >= now)
      .sort((a, b) => a.order - b.order);
  }

  /** Aggregated home feed composed from the configured home sections. */
  async getHome() {
    const settings = await appSettingsRepository.getOrCreate();
    const sections = (settings.homeSections || []).filter((s) => s.enabled).sort((a, b) => a.order - b.order);
    const now = new Date();
    const results = [];
    for (const section of sections) {
      const limit = section.itemLimit || 5;
      let items = [];
      switch (section.type) {
        case 'featured_content':
          items = await contentRepository.find({ _id: { $in: settings.featuredContent }, status: 'published' }, { select: PUBLIC_ITEM_SELECT, limit });
          if (!items.length) items = await contentRepository.find({ status: 'published', featured: true }, { select: PUBLIC_ITEM_SELECT, sort: { publishedAt: -1 }, limit });
          break;
        case 'featured_lectures':
          items = await lectureRepository.find({ _id: { $in: settings.featuredLectures }, status: 'published' }, { select: PUBLIC_ITEM_SELECT, limit });
          if (!items.length) items = await lectureRepository.find({ status: 'published', featured: true }, { select: PUBLIC_ITEM_SELECT, sort: { publishedAt: -1 }, limit });
          break;
        case 'featured_events':
          items = await eventRepository.find({ _id: { $in: settings.featuredEvents }, status: 'published' }, { select: PUBLIC_ITEM_SELECT, sort: { startDate: 1 }, limit });
          if (!items.length) items = await eventRepository.find({ status: 'published', $or: [{ endDate: { $gte: now } }, { endDate: null, startDate: { $gte: now } }] }, { select: PUBLIC_ITEM_SELECT, sort: { startDate: 1 }, limit });
          break;
        case 'latest_news':
          items = await newsRepository.find({ status: 'published' }, { select: PUBLIC_ITEM_SELECT, sort: { publishedAt: -1 }, limit });
          break;
        case 'announcements':
          items = await announcementService.active('app', { limit });
          break;
        case 'banners':
          items = this.activeBanners(settings.toJSON().banners).slice(0, limit);
          break;
        case 'centers':
          items = await centerRepository.find({ status: 'active' }, { select: PUBLIC_ITEM_SELECT, sort: { name: 1 }, limit });
          break;
        default:
          items = [];
      }
      results.push({ key: section.key, title: section.title, type: section.type, items });
    }
    return { sections: results, maintenanceMode: settings.maintenanceMode, forceUpdate: settings.forceUpdate };
  }
}

module.exports = new AppSettingsService();
