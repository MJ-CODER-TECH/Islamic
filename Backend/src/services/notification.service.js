'use strict';

const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildFilter, parseSort } = require('../utils/query');
const { stripHtml } = require('../utils/sanitize');
const { logger } = require('../config/logger');
const auditService = require('./audit.service');
const pushService = require('./notification/NotificationService');
const { notificationRepository } = require('../repositories/website.repository');
const { NOTIFICATION_STATUS, NOTIFICATION_STATUS_VALUES, NOTIFICATION_AUDIENCES } = require('../constants/statuses');
const { AUDIT_ACTIONS, MODULES } = require('../constants/audit');

const FIELDS = ['title', 'message', 'image', 'targetAudience', 'topic', 'data', 'scheduledAt'];
const POPULATE = { path: 'createdBy', select: 'name email' };

class NotificationService {
  async list(query = {}) {
    const { page, limit } = parsePagination(query);
    const filter = buildFilter(query, {
      status: { type: 'enum', values: NOTIFICATION_STATUS_VALUES },
      targetAudience: { type: 'enum', values: NOTIFICATION_AUDIENCES },
    });
    const sort = parseSort(query.sort, ['createdAt', 'scheduledAt', 'sentAt', 'status'], { createdAt: -1 });
    const { items, total } = await notificationRepository.paginate(filter, { page, limit, sort, populate: POPULATE });
    return { items, meta: buildPaginationMeta(page, limit, total) };
  }

  async getById(id) {
    const notification = await notificationRepository.findById(id, { populate: POPULATE });
    if (!notification) throw ApiError.notFound('Notification not found');
    return notification;
  }

  normalize(data) {
    if (data.title) data.title = stripHtml(data.title);
    if (data.message) data.message = stripHtml(data.message);
    if (data.data && (typeof data.data !== 'object' || Array.isArray(data.data))) delete data.data;
    return data;
  }

  async create(input, admin, ctx) {
    const data = this.normalize(pick(input, FIELDS));
    const status = data.scheduledAt ? NOTIFICATION_STATUS.SCHEDULED : NOTIFICATION_STATUS.DRAFT;
    const notification = await notificationRepository.create({ ...data, status, createdBy: admin._id, updatedBy: admin._id });
    await auditService.record({ admin, action: AUDIT_ACTIONS.CREATE, module: MODULES.NOTIFICATIONS, resourceId: notification._id, description: `Notification "${notification.title}" created`, ctx });
    return notification;
  }

  async update(id, input, admin, ctx) {
    const notification = await notificationRepository.findById(id);
    if (!notification) throw ApiError.notFound('Notification not found');
    if (![NOTIFICATION_STATUS.DRAFT, NOTIFICATION_STATUS.SCHEDULED].includes(notification.status)) {
      throw ApiError.badRequest('Only draft or scheduled notifications can be edited');
    }
    const data = this.normalize(pick(input, FIELDS));
    Object.assign(notification, data);
    if (data.scheduledAt !== undefined) notification.status = data.scheduledAt ? NOTIFICATION_STATUS.SCHEDULED : NOTIFICATION_STATUS.DRAFT;
    notification.updatedBy = admin._id;
    await notificationRepository.save(notification);
    await auditService.record({ admin, action: AUDIT_ACTIONS.UPDATE, module: MODULES.NOTIFICATIONS, resourceId: notification._id, description: `Notification "${notification.title}" updated`, ctx });
    return notification;
  }

  async remove(id, admin, ctx) {
    const notification = await notificationRepository.findById(id);
    if (!notification) throw ApiError.notFound('Notification not found');
    await notificationRepository.deleteById(id);
    await auditService.record({ admin, action: AUDIT_ACTIONS.DELETE, module: MODULES.NOTIFICATIONS, resourceId: notification._id, description: `Notification "${notification.title}" deleted`, ctx });
    return notification;
  }

  async cancel(id, admin, ctx) {
    const notification = await notificationRepository.findById(id);
    if (!notification) throw ApiError.notFound('Notification not found');
    if (![NOTIFICATION_STATUS.DRAFT, NOTIFICATION_STATUS.SCHEDULED].includes(notification.status)) {
      throw ApiError.badRequest('Only draft or scheduled notifications can be cancelled');
    }
    notification.status = NOTIFICATION_STATUS.CANCELLED;
    notification.updatedBy = admin._id;
    await notificationRepository.save(notification);
    await auditService.record({ admin, action: AUDIT_ACTIONS.STATUS_CHANGE, module: MODULES.NOTIFICATIONS, resourceId: notification._id, description: `Notification "${notification.title}" cancelled`, ctx });
    return notification;
  }

  /** Sends immediately (admin action). */
  async send(id, admin, ctx) {
    const notification = await notificationRepository.findById(id);
    if (!notification) throw ApiError.notFound('Notification not found');
    if (![NOTIFICATION_STATUS.DRAFT, NOTIFICATION_STATUS.SCHEDULED, NOTIFICATION_STATUS.FAILED].includes(notification.status)) {
      throw ApiError.badRequest(`Notification cannot be sent from status "${notification.status}"`);
    }
    const result = await this.dispatch(notification);
    await auditService.record({ admin, action: AUDIT_ACTIONS.NOTIFICATION_SEND, module: MODULES.NOTIFICATIONS, resourceId: notification._id, description: `Notification "${notification.title}" dispatched via ${result.provider}${result.simulated ? ' (simulated)' : ''}`, metadata: result, ctx });
    return notification;
  }

  /** Delivers through the configured provider and records the outcome. */
  async dispatch(notification) {
    try {
      const result = await pushService.send(notification);
      notification.status = NOTIFICATION_STATUS.SENT;
      notification.sentAt = new Date();
      notification.provider = result.provider;
      notification.providerResponse = result;
      notification.failureReason = undefined;
      await notificationRepository.save(notification);
      return result;
    } catch (err) {
      notification.status = NOTIFICATION_STATUS.FAILED;
      notification.provider = pushService.providerName;
      notification.failureReason = String(err.message || 'Unknown error').slice(0, 500);
      await notificationRepository.save(notification);
      logger.error('Notification dispatch failed', { id: String(notification._id), message: err.message });
      throw err instanceof ApiError ? err : ApiError.serviceUnavailable('Notification provider error');
    }
  }

  /** Background job entry point: processes due scheduled notifications. */
  async processDue(now = new Date()) {
    let processed = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const notification = await notificationRepository.claimNextDue(now);
      if (!notification) break;
      try {
        await this.dispatch(notification);
      } catch (_err) {
        // failure already recorded on the document
      }
      processed += 1;
      if (processed >= 100) break;
    }
    return processed;
  }
}

module.exports = new NotificationService();
