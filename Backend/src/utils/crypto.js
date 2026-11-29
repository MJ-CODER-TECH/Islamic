'use strict';

const crypto = require('crypto');

const generateToken = (bytes = 48) => crypto.randomBytes(bytes).toString('hex');
const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const randomId = () => crypto.randomUUID();

const generateTempPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*';
  const all = upper + lower + digits + symbols;
  const pickFrom = (set) => set[crypto.randomInt(set.length)];
  const chars = [pickFrom(upper), pickFrom(lower), pickFrom(digits), pickFrom(symbols)];
  while (chars.length < 16) chars.push(pickFrom(all));
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
};

/** Parses "15m", "7d", "3600" (seconds) into milliseconds. */
const durationToMs = (value) => {
  if (typeof value === 'number') return value * 1000;
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(String(value).trim());
  if (!match) throw new Error(`Invalid duration format: ${value}`);
  const amount = parseInt(match[1], 10);
  const unit = (match[2] || 's').toLowerCase();
  const multipliers = { ms: 1, s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return amount * multipliers[unit];
};

module.exports = { generateToken, sha256, randomId, generateTempPassword, durationToMs };
