'use strict';

const ApiError = require('../utils/ApiError');
const CrudService = require('./crud.service');
const { eventRepository } = require('../repositories/content.repositories');
const { EVENT_STATUS_VALUES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['title', 'slug', 'description', 'image', 'startDate', 'endDate', 'startTime', 'endTime', 'location', 'address', 'city', 'organizer', 'category', 'registrationUrl', 'status', 'featured', 'publishedAt'];

const startOfToday = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

class EventService extends CrudService {
  constructor() {
    super({
      repository: eventRepository,
      moduleName: MODULES.EVENTS,
      resourceName: 'Event',
      createFields: FIELDS,
      htmlFields: ['description'],
      textFields: ['title', 'location', 'address', 'city', 'organizer', 'category'],
      publicFilter: { status: { $in: ['published', 'cancelled'] } },
      filterConfig: {
        status: { type: 'enum', values: EVENT_STATUS_VALUES },
        category: { type: 'string', lowercase: true },
        city: { type: 'string' },
        featured: { type: 'boolean' },
        from: { type: 'dateFrom', field: 'startDate' },
        to: { type: 'dateTo', field: 'startDate' },
      },
      sortFields: ['startDate', 'endDate', 'createdAt', 'updatedAt', 'publishedAt', 'title', 'city'],
      defaultSort: { startDate: -1 },
      publicDefaultSort: { startDate: 1 },
    });
  }

  /** ?timeframe=upcoming|past|ongoing */
  extendListFilter(filter, query) {
    const now = new Date();
    switch (query.timeframe) {
      case 'upcoming':
        filter.$or = [{ endDate: { $gte: startOfToday() } }, { endDate: null, startDate: { $gte: startOfToday() } }];
        break;
      case 'past':
        filter.$and = [{ startDate: { $lt: now } }, { $or: [{ endDate: null }, { endDate: { $lt: startOfToday() } }] }];
        break;
      case 'ongoing':
        filter.startDate = { ...(filter.startDate || {}), $lte: now };
        filter.endDate = { $gte: startOfToday() };
        break;
      default:
        break;
    }
    return filter;
  }

  assertDates(startDate, endDate) {
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      throw ApiError.unprocessable('Validation failed', [{ field: 'endDate', message: 'endDate must be on or after startDate' }]);
    }
  }

  async beforeCreate(data) {
    this.assertDates(data.startDate, data.endDate);
  }

  async beforeUpdate(data, doc) {
    this.assertDates(data.startDate ?? doc.startDate, data.endDate ?? doc.endDate);
  }

  upcoming(query, options) {
    return this.list({ ...query, timeframe: 'upcoming', sort: query.sort || 'startDate' }, options);
  }

  past(query, options) {
    return this.list({ ...query, timeframe: 'past', sort: query.sort || '-startDate' }, options);
  }

  cancel(id, admin, ctx) {
    return this.setStatus(id, 'cancelled', admin, ctx);
  }
}

module.exports = new EventService();
