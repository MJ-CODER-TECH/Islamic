'use strict';

const fs = require('fs');
const path = require('path');
const winston = require('winston');
const config = require('./env');
const { redactInPlace } = require('../utils/redact');

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

if (config.logging.toFile) {
  fs.mkdirSync(config.logging.dir, { recursive: true });
}

const redactFormat = winston.format((info) => redactInPlace(info));

const jsonFormat = combine(timestamp(), errors({ stack: true }), redactFormat(), json());

const prettyFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  redactFormat(),
  printf(({ level, message, timestamp: ts, stack, service, ...meta }) => {
    const rest = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} ${level}: ${stack || message}${rest}`;
  })
);

const buildFileTransport = (filename, level) =>
  new winston.transports.File({
    filename: path.join(config.logging.dir, filename),
    level,
    maxsize: 10 * 1024 * 1024,
    maxFiles: 5,
    tailable: true,
  });

const appTransports = [];
if (config.isTest) {
  appTransports.push(new winston.transports.Console({ level: 'error', silent: !process.env.DEBUG_TESTS }));
} else {
  appTransports.push(new winston.transports.Console({ format: config.isProduction ? jsonFormat : prettyFormat }));
}
if (config.logging.toFile) {
  appTransports.push(buildFileTransport('app.log'));
  appTransports.push(buildFileTransport('error.log', 'error'));
}

const logger = winston.createLogger({
  level: config.logging.level,
  format: jsonFormat,
  defaultMeta: { service: 'sdi-backend', env: config.env },
  transports: appTransports,
  exitOnError: false,
});

const auditTransports = [];
if (config.logging.toFile) auditTransports.push(buildFileTransport('audit.log'));
else auditTransports.push(new winston.transports.Console({ silent: config.isTest, format: jsonFormat }));

const auditLogger = winston.createLogger({
  level: 'info',
  format: jsonFormat,
  defaultMeta: { service: 'sdi-backend', channel: 'audit' },
  transports: auditTransports,
  exitOnError: false,
});

logger.stream = {
  write: (message) => logger.http(String(message).trim()),
};

module.exports = { logger, auditLogger };
