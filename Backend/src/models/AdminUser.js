'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { ROLES, ROLE_VALUES, getEffectivePermissions } = require('../constants/roles');
const { ALL_PERMISSIONS } = require('../constants/permissions');
const { ADMIN_STATUS, ADMIN_STATUS_VALUES } = require('../constants/statuses');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const adminUserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_VALUES, default: ROLES.EDITOR, index: true },
    permissions: { type: [{ type: String, enum: ALL_PERMISSIONS }], default: [] },
    status: { type: String, enum: ADMIN_STATUS_VALUES, default: ADMIN_STATUS.ACTIVE, index: true },
    lastLoginAt: { type: Date },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date },
    passwordChangedAt: { type: Date },
    tokenVersion: { type: Number, default: 0 },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

adminUserSchema.plugin(toJSONPlugin, { hidden: ['passwordHash', 'passwordResetTokenHash', 'passwordResetExpiresAt', 'tokenVersion'] });
adminUserSchema.index({ createdAt: -1 });

adminUserSchema.virtual('isLocked').get(function isLocked() {
  return Boolean(this.lockedUntil && this.lockedUntil.getTime() > Date.now());
});

adminUserSchema.methods.comparePassword = function comparePassword(candidate) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(String(candidate), this.passwordHash);
};

adminUserSchema.methods.getEffectivePermissions = function effectivePermissions() {
  return getEffectivePermissions(this.role, this.permissions);
};

adminUserSchema.methods.hasPermission = function hasPermission(permission) {
  return this.getEffectivePermissions().includes(permission);
};

adminUserSchema.statics.hashPassword = (plain) => bcrypt.hash(String(plain), config.security.bcryptRounds);

module.exports = mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema);
