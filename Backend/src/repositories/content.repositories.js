'use strict';

const BaseRepository = require('./base.repository');
const { IslamicContent, Lecture, NewsArticle, Event, Media, Announcement, Center } = require('../models');

class EventRepository extends BaseRepository {
  constructor() {
    super(Event);
  }
}

class AnnouncementRepository extends BaseRepository {
  constructor() {
    super(Announcement);
  }

  /** Currently active + published announcements for a channel (website | app). */
  findActive(channel, { limit = 20 } = {}) {
    const now = new Date();
    const filter = {
      status: 'published',
      startAt: { $lte: now },
      $or: [{ endAt: null }, { endAt: { $exists: false } }, { endAt: { $gte: now } }],
    };
    if (channel) filter.audience = { $in: ['all', channel] };
    return this.find(filter, { sort: { priority: -1, startAt: -1 }, limit, select: '-createdBy -updatedBy' });
  }
}

module.exports = {
  contentRepository: new BaseRepository(IslamicContent),
  lectureRepository: new BaseRepository(Lecture),
  newsRepository: new BaseRepository(NewsArticle),
  eventRepository: new EventRepository(),
  mediaRepository: new BaseRepository(Media),
  announcementRepository: new AnnouncementRepository(),
  centerRepository: new BaseRepository(Center),
};
