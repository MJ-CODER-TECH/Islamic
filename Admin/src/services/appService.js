import {
  createDocumentService,
  createResourceService,
} from "./resourceService";

import { post } from "./api";

import { appSettings, appNotifications } from "../data/mockData";

/**
 * ============================================================
 * MOBILE APP SETTINGS
 * ============================================================
 *
 * Backend:
 *
 * GET   /app/settings
 * PUT   /app/settings
 * PATCH /app/settings
 *
 * AppSettings contains BOTH:
 *
 * 1. App configuration
 * 2. App home/content configuration
 *
 * Fields supported by backend:
 *
 * homeSections
 * featuredContent
 * featuredLectures
 * featuredEvents
 * banners
 * latestVersion
 * minimumSupportedVersion
 * forceUpdate
 * maintenanceMode
 * maintenanceMessage
 * playStoreUrl
 * appStoreUrl
 */

export const appSettingsService = createDocumentService(
  "/app/settings",
  appSettings,
);

/**
 * ============================================================
 * APP NOTIFICATIONS
 * ============================================================
 *
 * Backend:
 *
 * GET    /app/notifications
 * GET    /app/notifications/:id
 * POST   /app/notifications
 * PUT    /app/notifications/:id
 * POST   /app/notifications/:id/send
 * POST   /app/notifications/:id/cancel
 * DELETE /app/notifications/:id
 */

const notificationService = createResourceService(
  "/app/notifications",
  appNotifications,
);

export const appNotificationService = {
  ...notificationService,

  /**
   * Send notification immediately.
   */
  async send(id) {
    return post(`/app/notifications/${id}/send`);
  },

  /**
   * Cancel scheduled notification.
   */
  async cancel(id) {
    return post(`/app/notifications/${id}/cancel`);
  },
};

/**
 * ============================================================
 * APP SERVICE
 * ============================================================
 */

export const appService = {
  appSettingsService,
  appNotificationService,
};

export default appService;
