import {
  createDocumentService,
  createResourceService,
} from "./resourceService";

import { settings, announcements } from "../data/mockData";

/**
 * =========================================================
 * SETTINGS SERVICE
 * =========================================================
 *
 * Backend:
 *
 * GET /api/v1/admin/settings
 * PUT /api/v1/admin/settings
 *
 */

export const settingsService = createDocumentService("/settings", settings);

/**
 * =========================================================
 * ANNOUNCEMENT SERVICE
 * =========================================================
 *
 * Backend:
 *
 * GET    /api/v1/admin/announcements
 * GET    /api/v1/admin/announcements/:id
 * POST   /api/v1/admin/announcements
 * PUT    /api/v1/admin/announcements/:id
 * PATCH  /api/v1/admin/announcements/:id
 * DELETE /api/v1/admin/announcements/:id
 *
 * Backend fields:
 *
 * title
 * message
 * type
 * priority
 * audience
 * link
 * startAt
 * endAt
 * status
 * featured
 * publishedAt
 *
 */

export const announcementService = createResourceService(
  "/admin/announcements",
  announcements,
);

export default settingsService;
