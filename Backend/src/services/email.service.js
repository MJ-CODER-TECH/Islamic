'use strict';

const nodemailer = require('nodemailer');
const config = require('../config/env');
const { logger } = require('../config/logger');

class EmailService {
  constructor() {
    this.transporter = null;
  }

  isConfigured() {
    return Boolean(config.smtp.host && config.smtp.user);
  }

  getTransporter() {
    if (this.transporter) return this.transporter;
    if (this.isConfigured()) {
      this.transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        auth: { user: config.smtp.user, pass: config.smtp.password },
      });
    } else {
      // No SMTP configured: messages are rendered but never delivered.
      this.transporter = nodemailer.createTransport({ jsonTransport: true });
      if (!config.isTest) logger.warn('SMTP is not configured; outgoing emails will only be logged (without sensitive content)');
    }
    return this.transporter;
  }

  async send({ to, subject, text, html }) {
    const info = await this.getTransporter().sendMail({ from: config.smtp.from, to, subject, text, html });
    logger.info('Email dispatched', { to, subject, delivered: this.isConfigured(), messageId: info.messageId });
    return { delivered: this.isConfigured(), messageId: info.messageId };
  }

  async sendPasswordResetEmail({ to, name, resetUrl, expiresMinutes }) {
    const subject = 'Sunni Dawate Islami – Password reset request';
    const text = [
      `Assalamu Alaikum ${name || ''}`.trim() + ',',
      '',
      'A password reset was requested for your administrator account.',
      `Use the link below within ${expiresMinutes} minutes to choose a new password:`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n');
    const html = `<p>Assalamu Alaikum ${name || ''},</p><p>A password reset was requested for your administrator account.</p><p><a href="${resetUrl}">Reset your password</a> (valid for ${expiresMinutes} minutes).</p><p>If you did not request this, you can safely ignore this email.</p>`;
    return this.send({ to, subject, text, html });
  }
}

module.exports = new EmailService();
