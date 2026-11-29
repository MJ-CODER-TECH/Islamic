'use strict';

const config = require('../../config/env');
const ApiError = require('../../utils/ApiError');

/**
 * Firebase Cloud Messaging provider scaffold.
 * To enable: `npm install firebase-admin`, set NOTIFICATION_PROVIDER=fcm and
 * FCM_PROJECT_ID / FCM_SERVICE_ACCOUNT_PATH. The send() contract stays identical.
 */
class FcmNotificationProvider {
  constructor() {
    this.name = 'fcm';
    this.messaging = null;
  }

  getMessaging() {
    if (this.messaging) return this.messaging;
    const { projectId, serviceAccountPath } = config.notifications.fcm;
    if (!projectId || !serviceAccountPath) throw ApiError.serviceUnavailable('FCM provider is not configured');
    let admin;
    try {
      // eslint-disable-next-line global-require, import/no-unresolved
      admin = require('firebase-admin');
    } catch (_err) {
      throw ApiError.serviceUnavailable('firebase-admin is not installed. Run "npm install firebase-admin"');
    }
    if (!admin.apps.length) {
      // eslint-disable-next-line global-require, import/no-dynamic-require
      admin.initializeApp({ credential: admin.credential.cert(require(serviceAccountPath)), projectId });
    }
    this.messaging = admin.messaging();
    return this.messaging;
  }

  async send({ title, message, image, targetAudience, topic, data }) {
    const messaging = this.getMessaging();
    const target = targetAudience === 'topic' && topic ? topic : targetAudience === 'all' ? 'all' : targetAudience;
    const payload = {
      topic: target,
      notification: { title, body: message, ...(image ? { imageUrl: image } : {}) },
      data: Object.fromEntries(Object.entries(data || {}).map(([k, v]) => [k, String(v)])),
    };
    const messageId = await messaging.send(payload);
    return { success: true, simulated: false, messageId, topic: target };
  }
}

module.exports = FcmNotificationProvider;
