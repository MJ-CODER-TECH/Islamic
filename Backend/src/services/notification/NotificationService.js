'use strict';

const config = require('../../config/env');
const NoopNotificationProvider = require('./noop.provider');
const FcmNotificationProvider = require('./fcm.provider');

/**
 * Push notification abstraction. Providers implement:
 *   send({ title, message, image, targetAudience, topic, data }) -> { success, simulated, ... }
 */
class NotificationService {
  constructor(provider) {
    this.provider = provider;
  }

  static createProvider(name) {
    switch (name) {
      case 'fcm':
        return new FcmNotificationProvider();
      case 'noop':
      default:
        return new NoopNotificationProvider();
    }
  }

  get providerName() {
    return this.provider.name;
  }

  async send(notification) {
    const result = await this.provider.send({
      title: notification.title,
      message: notification.message,
      image: notification.image,
      targetAudience: notification.targetAudience,
      topic: notification.topic,
      data: notification.data,
    });
    return { provider: this.provider.name, ...result };
  }
}

module.exports = new NotificationService(NotificationService.createProvider(config.notifications.provider));
module.exports.NotificationService = NotificationService;
