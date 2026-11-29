'use strict';

const config = require('../config/env');
const { ROLE_VALUES } = require('../constants/roles');
const { ALL_PERMISSIONS } = require('../constants/permissions');
const { WEBSITE_SECTION_KEYS } = require('../constants/website');

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });

const successResponse = (dataSchema, description = 'Successful response') => ({
  description,
  content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean', example: true }, message: { type: 'string' }, data: dataSchema, meta: { type: 'object' } } } } },
});

const paginatedResponse = (itemSchema) => ({
  description: 'Paginated list',
  content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean', example: true }, message: { type: 'string' }, data: { type: 'array', items: itemSchema }, meta: ref('PaginationMeta') } } } },
});

const errorResponses = (codes = [400, 401, 403, 404, 422, 429, 500]) =>
  Object.fromEntries(codes.map((code) => [code, { description: { 400: 'Bad request', 401: 'Authentication required', 403: 'Insufficient permissions', 404: 'Resource not found', 409: 'Conflict / duplicate', 413: 'Payload too large', 415: 'Unsupported media type', 422: 'Validation failed', 423: 'Account locked', 429: 'Rate limited', 500: 'Internal server error', 503: 'Service unavailable' }[code], content: { 'application/json': { schema: ref('ErrorResponse') } } }]));

const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } };
const slugParam = { name: 'slug', in: 'path', required: true, schema: { type: 'string' } };
const listParams = (filters = []) => [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
  { name: 'sort', in: 'query', schema: { type: 'string', example: '-createdAt' }, description: 'Whitelisted field, prefix with - for descending' },
  { name: 'q', in: 'query', schema: { type: 'string', maxLength: 100 }, description: 'Search term' },
  ...filters.map((f) => ({ name: f, in: 'query', schema: { type: 'string' } })),
];

const secured = { security: [{ bearerAuth: [] }] };

/** Generates admin CRUD path docs for a module. */
const adminCrudPaths = (base, tag, schema, { filters = [], publishable = true } = {}) => {
  const paths = {
    [base]: {
      get: { tags: [tag], summary: `List ${tag}`, ...secured, parameters: listParams(['status', ...filters]), responses: { 200: paginatedResponse(ref(schema)), ...errorResponses([401, 403, 422, 429]) } },
      post: { tags: [tag], summary: `Create ${tag}`, ...secured, requestBody: { required: true, content: { 'application/json': { schema: ref(`${schema}Input`) } } }, responses: { 201: successResponse(ref(schema), 'Created'), ...errorResponses([401, 403, 409, 422, 429]) } },
    },
    [`${base}/{id}`]: {
      get: { tags: [tag], summary: `Get ${tag} by id`, ...secured, parameters: [idParam], responses: { 200: successResponse(ref(schema)), ...errorResponses([401, 403, 404, 422]) } },
      put: { tags: [tag], summary: `Update ${tag}`, ...secured, parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: ref(`${schema}Input`) } } }, responses: { 200: successResponse(ref(schema)), ...errorResponses([401, 403, 404, 409, 422]) } },
      delete: { tags: [tag], summary: `Delete ${tag}`, ...secured, parameters: [idParam], responses: { 200: successResponse({ type: 'object', properties: { _id: { type: 'string' } } }), ...errorResponses([401, 403, 404, 422]) } },
    },
  };
  if (publishable) {
    for (const action of ['publish', 'unpublish', 'archive']) {
      paths[`${base}/{id}/${action}`] = { post: { tags: [tag], summary: `${action} ${tag}`, ...secured, parameters: [idParam], responses: { 200: successResponse(ref(schema)), ...errorResponses([401, 403, 404]) } } };
    }
  }
  return paths;
};

/** Generates the read-only docs shared by /public and /app. */
const readOnlyPaths = (prefix, tagPrefix) => {
  const tag = `${tagPrefix} API`;
  const list = (path, schema, filters = []) => ({ [path]: { get: { tags: [tag], summary: `List published ${schema}`, parameters: listParams(filters), responses: { 200: paginatedResponse(ref(schema)), ...errorResponses([422, 429]) } } } });
  const bySlug = (path, schema) => ({ [path]: { get: { tags: [tag], summary: `Get published ${schema} by slug`, parameters: [slugParam], responses: { 200: successResponse(ref(schema)), ...errorResponses([404, 422, 429]) } } } });
  return {
    ...list(`${prefix}/content`, 'Content', ['category', 'featured', 'tag']),
    ...bySlug(`${prefix}/content/{slug}`, 'Content'),
    ...list(`${prefix}/news`, 'News', ['category', 'featured', 'tag']),
    ...bySlug(`${prefix}/news/{slug}`, 'News'),
    ...list(`${prefix}/lectures`, 'Lecture', ['category', 'language', 'speaker', 'featured']),
    ...bySlug(`${prefix}/lectures/{slug}`, 'Lecture'),
    ...list(`${prefix}/events`, 'Event', ['category', 'city', 'featured', 'from', 'to', 'timeframe']),
    ...list(`${prefix}/events/upcoming`, 'Event', ['category', 'city']),
    ...list(`${prefix}/events/past`, 'Event', ['category', 'city']),
    ...bySlug(`${prefix}/events/{slug}`, 'Event'),
    ...list(`${prefix}/media`, 'Media', ['type', 'category', 'featured']),
    [`${prefix}/media/{id}`]: { get: { tags: [tag], summary: 'Get published media by id', parameters: [idParam], responses: { 200: successResponse(ref('Media')), ...errorResponses([404, 422]) } } },
    [`${prefix}/announcements`]: { get: { tags: [tag], summary: 'Currently active announcements', parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer', maximum: 50 } }], responses: { 200: successResponse({ type: 'array', items: ref('Announcement') }) } } },
    ...list(`${prefix}/centers`, 'Center', ['city', 'state', 'country']),
    ...bySlug(`${prefix}/centers/{slug}`, 'Center'),
    [`${prefix}/search`]: { get: { tags: [tag], summary: 'Cross-module search (published only)', parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }, { name: 'limit', in: 'query', schema: { type: 'integer', maximum: 10 } }], responses: { 200: successResponse({ type: 'object' }), ...errorResponses([422]) } } },
    [`${prefix}/website`]: { get: { tags: [tag], summary: 'All website sections', responses: { 200: successResponse({ type: 'object' }) } } },
    [`${prefix}/website/{key}`]: { get: { tags: [tag], summary: 'Website section', parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string', enum: WEBSITE_SECTION_KEYS } }], responses: { 200: successResponse(ref('WebsiteSection')), ...errorResponses([404]) } } },
  };
};

const str = (extra = {}) => ({ type: 'string', ...extra });
const publishableProps = { status: str({ enum: ['draft', 'published', 'archived'] }), featured: { type: 'boolean' }, publishedAt: str({ format: 'date-time', nullable: true }) };
const auditProps = { _id: str(), createdAt: str({ format: 'date-time' }), updatedAt: str({ format: 'date-time' }) };

const inputAndModel = (name, props, required = []) => ({
  [`${name}Input`]: { type: 'object', required, properties: props },
  [name]: { type: 'object', properties: { ...auditProps, ...props } },
});

const schemas = {
  ErrorResponse: { type: 'object', properties: { success: { type: 'boolean', example: false }, message: str(), errors: { type: 'array', items: { type: 'object', properties: { field: str(), message: str(), location: str() } } }, code: str() } },
  PaginationMeta: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } } },
  LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: str({ format: 'email' }), password: str({ format: 'password' }) } },
  TokenResponse: { type: 'object', properties: { admin: ref('AdminUser'), accessToken: str(), refreshToken: str(), tokenType: str({ example: 'Bearer' }), expiresIn: { type: 'integer', description: 'Access token lifetime in seconds' } } },
  AdminUser: { type: 'object', properties: { ...auditProps, name: str(), email: str({ format: 'email' }), role: str({ enum: ROLE_VALUES }), permissions: { type: 'array', items: str({ enum: ALL_PERMISSIONS }) }, status: str({ enum: ['active', 'suspended', 'disabled'] }), lastLoginAt: str({ format: 'date-time', nullable: true }), effectivePermissions: { type: 'array', items: str() } } },
  AdminUserInput: { type: 'object', required: ['name', 'email', 'password'], properties: { name: str(), email: str({ format: 'email' }), password: str({ format: 'password', minLength: 8 }), role: str({ enum: ROLE_VALUES }), permissions: { type: 'array', items: str({ enum: ALL_PERMISSIONS }) }, status: str({ enum: ['active', 'suspended', 'disabled'] }) } },
  ...inputAndModel('Content', { title: str(), arabicTitle: str(), slug: str(), shortDescription: str(), content: str(), arabicContent: str(), englishContent: str(), category: str(), author: str(), coverImage: str({ format: 'uri' }), tags: { type: 'array', items: str() }, ...publishableProps }, ['title', 'category']),
  ...inputAndModel('Lecture', { title: str(), slug: str(), speaker: str(), description: str(), category: str(), language: str(), thumbnail: str({ format: 'uri' }), audioUrl: str({ format: 'uri' }), videoUrl: str({ format: 'uri' }), duration: { type: 'integer', description: 'seconds' }, tags: { type: 'array', items: str() }, ...publishableProps }, ['title', 'speaker']),
  ...inputAndModel('News', { title: str(), slug: str(), excerpt: str(), content: str(), featuredImage: str({ format: 'uri' }), category: str(), author: str(), tags: { type: 'array', items: str() }, ...publishableProps }, ['title']),
  ...inputAndModel('Event', { title: str(), slug: str(), description: str(), image: str({ format: 'uri' }), startDate: str({ format: 'date-time' }), endDate: str({ format: 'date-time' }), startTime: str({ example: '18:30' }), endTime: str({ example: '21:00' }), location: str(), address: str(), city: str(), organizer: str(), category: str(), registrationUrl: str({ format: 'uri' }), ...publishableProps, status: str({ enum: ['draft', 'published', 'cancelled', 'archived'] }) }, ['title', 'startDate']),
  ...inputAndModel('Media', { title: str(), description: str(), type: str({ enum: ['image', 'video', 'audio'] }), url: str({ format: 'uri' }), thumbnail: str({ format: 'uri' }), mimeType: str(), size: { type: 'integer' }, duration: { type: 'integer' }, checksum: str(), category: str(), tags: { type: 'array', items: str() }, ...publishableProps }, ['title', 'type', 'url']),
  ...inputAndModel('Announcement', { title: str(), message: str(), type: str({ enum: ['general', 'info', 'warning', 'urgent'] }), priority: str({ enum: ['low', 'normal', 'high', 'critical'] }), audience: str({ enum: ['all', 'website', 'app'] }), link: str({ format: 'uri' }), startAt: str({ format: 'date-time' }), endAt: str({ format: 'date-time' }), ...publishableProps }, ['title', 'message']),
  ...inputAndModel('Center', { name: str(), slug: str(), city: str(), state: str(), country: str(), address: str(), phone: str(), email: str({ format: 'email' }), mapUrl: str({ format: 'uri' }), latitude: { type: 'number' }, longitude: { type: 'number' }, description: str(), image: str({ format: 'uri' }), status: str({ enum: ['active', 'inactive'] }) }, ['name', 'city']),
  ...inputAndModel('QuranPdf', { title: str(), description: str(), version: str(), fileUrl: str({ format: 'uri' }), fileSize: { type: 'integer' }, mimeType: str({ example: 'application/pdf' }), checksum: str(), isActive: { type: 'boolean' } }, ['title', 'version', 'fileUrl']),
  ...inputAndModel('Surah', { number: { type: 'integer', minimum: 1, maximum: 114 }, arabicName: str(), transliteration: str(), englishName: str(), revelationType: str({ enum: ['meccan', 'medinan'] }), totalAyahs: { type: 'integer' }, order: { type: 'integer' }, status: str({ enum: ['draft', 'published'] }), metadata: { type: 'object' } }, ['number', 'arabicName', 'transliteration', 'revelationType', 'totalAyahs']),
  ...inputAndModel('Ayah', { surahId: str(), ayahNumber: { type: 'integer' }, arabicText: str(), translation: str(), transliteration: str(), status: str({ enum: ['draft', 'published'] }) }, ['surahId', 'ayahNumber', 'arabicText']),
  ...inputAndModel('Notification', { title: str(), message: str(), image: str({ format: 'uri' }), targetAudience: str({ enum: ['all', 'android', 'ios', 'topic'] }), topic: str(), data: { type: 'object' }, scheduledAt: str({ format: 'date-time' }), status: str({ enum: ['draft', 'scheduled', 'sending', 'sent', 'cancelled', 'failed'] }), sentAt: str({ format: 'date-time' }) }, ['title', 'message']),
  WebsiteSection: { type: 'object', properties: { key: str({ enum: WEBSITE_SECTION_KEYS }), data: { type: 'object' }, updatedAt: str({ format: 'date-time' }) } },
  AppSettings: { type: 'object', properties: { homeSections: { type: 'array', items: { type: 'object', properties: { key: str(), title: str(), type: str(), enabled: { type: 'boolean' }, order: { type: 'integer' }, itemLimit: { type: 'integer' } } } }, featuredContent: { type: 'array', items: str() }, featuredLectures: { type: 'array', items: str() }, featuredEvents: { type: 'array', items: str() }, banners: { type: 'array', items: { type: 'object', properties: { title: str(), imageUrl: str(), linkUrl: str(), order: { type: 'integer' }, isActive: { type: 'boolean' } } } }, latestVersion: { type: 'object', properties: { android: str(), ios: str() } }, minimumSupportedVersion: { type: 'object', properties: { android: str(), ios: str() } }, forceUpdate: { type: 'boolean' }, maintenanceMode: { type: 'boolean' }, maintenanceMessage: str(), playStoreUrl: str(), appStoreUrl: str() } },
  AuditLog: { type: 'object', properties: { ...auditProps, admin: { type: 'object' }, adminEmail: str(), action: str(), module: str(), resourceId: str(), description: str(), ipAddress: str(), userAgent: str(), timestamp: str({ format: 'date-time' }), metadata: { type: 'object' } } },
  UploadResult: { type: 'object', properties: { url: str(), key: str(), provider: str(), kind: str(), mimeType: str(), extension: str(), size: { type: 'integer' }, checksum: str(), originalName: str() } },
};

const authPaths = {
  '/auth/login': { post: { tags: ['Auth'], summary: 'Administrator login', requestBody: { required: true, content: { 'application/json': { schema: ref('LoginRequest') } } }, responses: { 200: successResponse(ref('TokenResponse')), ...errorResponses([401, 403, 422, 423, 429]) } } },
  '/auth/refresh': { post: { tags: ['Auth'], summary: 'Rotate refresh token (body or HTTP-only cookie)', requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { refreshToken: str() } } } } }, responses: { 200: successResponse(ref('TokenResponse')), ...errorResponses([401, 422]) } } },
  '/auth/logout': { post: { tags: ['Auth'], summary: 'Revoke refresh token / logout', ...secured, requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { refreshToken: str(), allDevices: { type: 'boolean' } } } } } }, responses: { 200: successResponse({ type: 'null' }) } } },
  '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Request password reset email', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: str({ format: 'email' }) } } } } }, responses: { 200: successResponse({ type: 'null' }), ...errorResponses([422, 429]) } } },
  '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Reset password with emailed token', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['token', 'newPassword'], properties: { token: str(), newPassword: str({ format: 'password' }) } } } } }, responses: { 200: successResponse({ type: 'null' }), ...errorResponses([400, 422, 429]) } } },
  '/auth/me': { get: { tags: ['Auth'], summary: 'Current administrator profile', ...secured, responses: { 200: successResponse(ref('AdminUser')), ...errorResponses([401]) } } },
  '/auth/change-password': { post: { tags: ['Auth'], summary: 'Change own password (revokes other sessions)', ...secured, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['currentPassword', 'newPassword'], properties: { currentPassword: str(), newPassword: str() } } } } }, responses: { 200: successResponse(ref('TokenResponse')), ...errorResponses([400, 401, 422]) } } },
};

const adminUsersPaths = {
  '/admin/users': {
    get: { tags: ['Admin Users'], summary: 'List admins (users.read)', ...secured, parameters: listParams(['role', 'status']), responses: { 200: paginatedResponse(ref('AdminUser')), ...errorResponses([401, 403]) } },
    post: { tags: ['Admin Users'], summary: 'Create admin (users.create)', ...secured, requestBody: { required: true, content: { 'application/json': { schema: ref('AdminUserInput') } } }, responses: { 201: successResponse(ref('AdminUser')), ...errorResponses([401, 403, 409, 422]) } },
  },
  '/admin/users/{id}': {
    get: { tags: ['Admin Users'], summary: 'Get admin', ...secured, parameters: [idParam], responses: { 200: successResponse(ref('AdminUser')), ...errorResponses([401, 403, 404]) } },
    put: { tags: ['Admin Users'], summary: 'Update admin', ...secured, parameters: [idParam], requestBody: { content: { 'application/json': { schema: ref('AdminUserInput') } } }, responses: { 200: successResponse(ref('AdminUser')), ...errorResponses([400, 401, 403, 404, 409, 422]) } },
    delete: { tags: ['Admin Users'], summary: 'Delete admin (users.delete)', ...secured, parameters: [idParam], responses: { 200: successResponse({ type: 'object' }), ...errorResponses([400, 401, 403, 404]) } },
  },
  '/admin/users/{id}/suspend': { post: { tags: ['Admin Users'], summary: 'Suspend admin (revokes sessions)', ...secured, parameters: [idParam], responses: { 200: successResponse(ref('AdminUser')), ...errorResponses([400, 401, 403, 404]) } } },
  '/admin/users/{id}/activate': { post: { tags: ['Admin Users'], summary: 'Activate admin', ...secured, parameters: [idParam], responses: { 200: successResponse(ref('AdminUser')), ...errorResponses([401, 403, 404]) } } },
  '/admin/users/{id}/reset-password': { post: { tags: ['Admin Users'], summary: 'Reset admin password', ...secured, parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['newPassword'], properties: { newPassword: str() } } } } }, responses: { 200: successResponse({ type: 'null' }), ...errorResponses([401, 403, 404, 422]) } } },
};

const quranPaths = {
  '/admin/quran/pdf': {
    get: { tags: ['Admin Quran'], summary: 'List Quran PDF versions', ...secured, parameters: listParams(['isActive']), responses: { 200: paginatedResponse(ref('QuranPdf')), ...errorResponses([401, 403]) } },
    post: { tags: ['Admin Quran'], summary: 'Register a Quran PDF (upload the file first via /admin/uploads/pdf)', ...secured, requestBody: { required: true, content: { 'application/json': { schema: ref('QuranPdfInput') } } }, responses: { 201: successResponse(ref('QuranPdf')), ...errorResponses([401, 403, 422]) } },
  },
  '/admin/quran/pdf/{id}': {
    put: { tags: ['Admin Quran'], summary: 'Update Quran PDF metadata (isActive=true deactivates others)', ...secured, parameters: [idParam], requestBody: { content: { 'application/json': { schema: ref('QuranPdfInput') } } }, responses: { 200: successResponse(ref('QuranPdf')), ...errorResponses([401, 403, 404, 422]) } },
    delete: { tags: ['Admin Quran'], summary: 'Delete Quran PDF metadata', ...secured, parameters: [idParam], responses: { 200: successResponse({ type: 'object' }), ...errorResponses([401, 403, 404]) } },
  },
  ...adminCrudPaths('/admin/quran/surahs', 'Admin Quran', 'Surah', { filters: ['revelationType'], publishable: false }),
  '/admin/quran/surahs/{id}/ayahs': { get: { tags: ['Admin Quran'], summary: 'List ayahs of a surah (id or surah number)', ...secured, parameters: [idParam, ...listParams(['status'])], responses: { 200: paginatedResponse(ref('Ayah')), ...errorResponses([401, 403, 404]) } } },
  '/admin/quran/ayahs': { post: { tags: ['Admin Quran'], summary: 'Create ayah', ...secured, requestBody: { required: true, content: { 'application/json': { schema: ref('AyahInput') } } }, responses: { 201: successResponse(ref('Ayah')), ...errorResponses([401, 403, 409, 422]) } } },
  '/admin/quran/ayahs/{id}': {
    put: { tags: ['Admin Quran'], summary: 'Update ayah', ...secured, parameters: [idParam], requestBody: { content: { 'application/json': { schema: ref('AyahInput') } } }, responses: { 200: successResponse(ref('Ayah')), ...errorResponses([401, 403, 404, 409, 422]) } },
    delete: { tags: ['Admin Quran'], summary: 'Delete ayah', ...secured, parameters: [idParam], responses: { 200: successResponse({ type: 'object' }), ...errorResponses([401, 403, 404]) } },
  },
  '/quran/pdf': { get: { tags: ['Quran API'], summary: 'Active Quran PDF metadata (clients cache by checksum/version, may bundle offline)', responses: { 200: successResponse(ref('QuranPdf')), ...errorResponses([404]) } } },
  '/quran/surahs': { get: { tags: ['Quran API'], summary: 'Published surahs', parameters: listParams(['revelationType']), responses: { 200: paginatedResponse(ref('Surah')) } } },
  '/quran/surahs/{id}': { get: { tags: ['Quran API'], summary: 'Published surah by id or number', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: successResponse(ref('Surah')), ...errorResponses([404]) } } },
  '/quran/surahs/{id}/ayahs': { get: { tags: ['Quran API'], summary: 'Published ayahs of a surah', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, ...listParams()], responses: { 200: paginatedResponse(ref('Ayah')), ...errorResponses([404]) } } },
};

const platformPaths = {
  '/admin/website/{key}': {
    get: { tags: ['Admin Website'], summary: 'Get website section', ...secured, parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string', enum: WEBSITE_SECTION_KEYS } }], responses: { 200: successResponse(ref('WebsiteSection')), ...errorResponses([401, 403, 404]) } },
    put: { tags: ['Admin Website'], summary: 'Update website section (fields whitelisted per section)', ...secured, parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string', enum: WEBSITE_SECTION_KEYS } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' } } } }, responses: { 200: successResponse(ref('WebsiteSection')), ...errorResponses([401, 403, 404, 422]) } },
  },
  '/admin/app/settings': {
    get: { tags: ['Admin App'], summary: 'Mobile app settings', ...secured, responses: { 200: successResponse(ref('AppSettings')), ...errorResponses([401, 403]) } },
    put: { tags: ['Admin App'], summary: 'Update mobile app settings', ...secured, requestBody: { required: true, content: { 'application/json': { schema: ref('AppSettings') } } }, responses: { 200: successResponse(ref('AppSettings')), ...errorResponses([401, 403, 422]) } },
  },
  '/admin/notifications': {
    get: { tags: ['Admin Notifications'], summary: 'List notifications', ...secured, parameters: listParams(['status', 'targetAudience']), responses: { 200: paginatedResponse(ref('Notification')) } },
    post: { tags: ['Admin Notifications'], summary: 'Create notification (scheduledAt => scheduled)', ...secured, requestBody: { required: true, content: { 'application/json': { schema: ref('NotificationInput') } } }, responses: { 201: successResponse(ref('Notification')), ...errorResponses([401, 403, 422]) } },
  },
  '/admin/notifications/{id}/send': { post: { tags: ['Admin Notifications'], summary: 'Send now via configured provider (noop provider simulates)', ...secured, parameters: [idParam], responses: { 200: successResponse(ref('Notification')), ...errorResponses([400, 401, 403, 404, 503]) } } },
  '/admin/notifications/{id}/cancel': { post: { tags: ['Admin Notifications'], summary: 'Cancel draft/scheduled notification', ...secured, parameters: [idParam], responses: { 200: successResponse(ref('Notification')), ...errorResponses([400, 404]) } } },
  '/admin/logs': { get: { tags: ['Admin Logs'], summary: 'Audit logs (logs.read)', ...secured, parameters: listParams(['admin', 'module', 'action', 'resourceId', 'from', 'to']), responses: { 200: paginatedResponse(ref('AuditLog')), ...errorResponses([401, 403]) } } },
  '/admin/uploads/{kind}': { post: { tags: ['Admin Uploads'], summary: 'Upload a file (image | pdf | audio | video). Validated by extension, MIME type, magic bytes and size.', ...secured, parameters: [{ name: 'kind', in: 'path', required: true, schema: { type: 'string', enum: ['image', 'pdf', 'audio', 'video'] } }], requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } } } }, responses: { 201: successResponse(ref('UploadResult')), ...errorResponses([400, 401, 403, 413, 415, 429]) } } },
  '/admin/dashboard/stats': { get: { tags: ['Admin Dashboard'], summary: 'Aggregated counts', ...secured, responses: { 200: successResponse({ type: 'object' }) } } },
  '/app/settings': { get: { tags: ['Mobile API'], summary: 'Public app settings (versions, force update, maintenance, store links, banners)', responses: { 200: successResponse(ref('AppSettings')) } } },
  '/app/home': { get: { tags: ['Mobile API'], summary: 'Composed home feed based on configured home sections', responses: { 200: successResponse({ type: 'object' }) } } },
};

const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Sunni Dawate Islami – Central Backend API',
    version: '1.0.0',
    description: 'Single source of truth for the Admin Panel, Public Website and Mobile Application.\n\nAll responses follow `{ success, message, data, meta }` / `{ success, message, errors }`.',
  },
  servers: [{ url: `${config.urls.publicBase}${config.apiPrefix}` }],
  tags: [
    { name: 'Auth' }, { name: 'Admin Users' }, { name: 'Admin Quran' }, { name: 'Admin Content' }, { name: 'Admin Lectures' }, { name: 'Admin News' }, { name: 'Admin Events' }, { name: 'Admin Media' }, { name: 'Admin Announcements' }, { name: 'Admin Centers' }, { name: 'Admin Website' }, { name: 'Admin App' }, { name: 'Admin Notifications' }, { name: 'Admin Logs' }, { name: 'Admin Uploads' }, { name: 'Admin Dashboard' }, { name: 'Public API' }, { name: 'Mobile API' }, { name: 'Quran API' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas,
  },
  paths: {
    ...authPaths,
    ...adminUsersPaths,
    ...quranPaths,
    ...adminCrudPaths('/admin/content', 'Admin Content', 'Content', { filters: ['category', 'featured', 'author', 'tag'] }),
    ...adminCrudPaths('/admin/lectures', 'Admin Lectures', 'Lecture', { filters: ['category', 'language', 'speaker', 'featured'] }),
    ...adminCrudPaths('/admin/news', 'Admin News', 'News', { filters: ['category', 'featured', 'author', 'tag'] }),
    ...adminCrudPaths('/admin/events', 'Admin Events', 'Event', { filters: ['category', 'city', 'featured', 'from', 'to', 'timeframe'] }),
    '/admin/events/{id}/cancel': { post: { tags: ['Admin Events'], summary: 'Cancel event', ...secured, parameters: [idParam], responses: { 200: successResponse(ref('Event')), ...errorResponses([401, 403, 404]) } } },
    ...adminCrudPaths('/admin/media', 'Admin Media', 'Media', { filters: ['type', 'category', 'featured'] }),
    ...adminCrudPaths('/admin/announcements', 'Admin Announcements', 'Announcement', { filters: ['type', 'priority', 'audience'] }),
    ...adminCrudPaths('/admin/centers', 'Admin Centers', 'Center', { filters: ['city', 'state', 'country'], publishable: false }),
    ...platformPaths,
    ...readOnlyPaths('/public', 'Public'),
    ...readOnlyPaths('/app', 'Mobile'),
  },
};

module.exports = openapi;
