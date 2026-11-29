'use strict';

const auditLogRepository = require('../repositories/auditLog.repository');
const { auditLogger, logger } = require('../config/logger');
const { redactObject } = require('../utils/redact');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildFilter, parseSort } = require('../utils/query');
const { AUDIT_ACTION_VALUES, MODULE_VALUES } = require('../constants/audit');

class AuditService {
  /**
   * Records an audit entry. Never throws: auditing must not break the main request.
   * Metadata is redacted so passwords / tokens can never be persisted.
   */
  async record({ admin, action, module, resourceId, description, metadata, ctx = {} }) {
    const entry = {
      admin: admin ? admin._id || admin : undefined,
      adminEmail: admin && admin.email ? admin.email : undefined,
      action,
      module,
      resourceId: resourceId ? String(resourceId) : undefined,
      description,
      ipAddress: ctx.ip,
      userAgent: ctx.userAgent,
      metadata: redactObject(metadata) || {},
      timestamp: new Date(),
    };
    try {
      auditLogger.info(description || action, { ...entry, admin: entry.admin ? String(entry.admin) : undefined, requestId: ctx.requestId });
      await auditLogRepository.create(entry);
    } catch (err) {
      logger.error('Failed to persist audit log', { message: err.message, action, module });
    }
  }

  async list(query = {}) {
    const { page, limit } = parsePagination(query);
    const filter = buildFilter(query, {
      admin: { type: 'objectId' },
      module: { type: 'enum', values: MODULE_VALUES },
      action: { type: 'enum', values: AUDIT_ACTION_VALUES },
      resourceId: { type: 'string' },
      from: { type: 'dateFrom', field: 'timestamp' },
      to: { type: 'dateTo', field: 'timestamp' },
    });
    const sort = parseSort(query.sort, ['timestamp', 'action', 'module'], { timestamp: -1 });
    const { items, total } = await auditLogRepository.paginate(filter, { page, limit, sort, populate: { path: 'admin', select: 'name email role' } });
    return { items, meta: buildPaginationMeta(page, limit, total) };
  }
}

module.exports = new AuditService();
