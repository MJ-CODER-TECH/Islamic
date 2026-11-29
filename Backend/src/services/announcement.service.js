'use strict';

const CrudService = require('./crud.service');
const { announcementRepository } = require('../repositories/content.repositories');
const { CONTENT_STATUS_VALUES, ANNOUNCEMENT_TYPES, ANNOUNCEMENT_PRIORITIES, AUDIENCES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['title', 'message', 'type', 'priority', 'audience', 'link', 'startAt', 'endAt', 'status', 'featured', 'publishedAt'];

class AnnouncementService extends CrudService {
  constructor() {
    super({
      repository: announcementRepository,
      moduleName: MODULES.ANNOUNCEMENTS,
      resourceName: 'Announcement',
      createFields: FIELDS,
      hasSlug: false,
      textFields: ['title', 'message'],
      search: { mode: 'regex', fields: ['title', 'message'] },
      filterConfig: {
        status: { type: 'enum', values: CONTENT_STATUS_VALUES },
        type: { type: 'enum', values: ANNOUNCEMENT_TYPES },
        priority: { type: 'enum', values: ANNOUNCEMENT_PRIORITIES },
        audience: { type: 'enum', values: AUDIENCES },
      },
      sortFields: ['createdAt', 'updatedAt', 'startAt', 'endAt', 'priority', 'title'],
    });
  }

  /** Public/mobile: only currently active, published announcements. */
  async active(channel, { limit = 20 } = {}) {
    const items = await announcementRepository.findActive(channel, { limit: Math.min(Number(limit) || 20, 50) });
    return items;
  }
}

module.exports = new AnnouncementService();
