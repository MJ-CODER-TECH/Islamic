'use strict';

const mongoose = require('mongoose');
const { ANNOUNCEMENT_TYPES, ANNOUNCEMENT_PRIORITIES, AUDIENCES } = require('../constants/statuses');
const toJSONPlugin = require('./plugins/toJSON.plugin');
const publishablePlugin = require('./plugins/publishable.plugin');

const { Schema } = mongoose;

const announcementSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    type: { type: String, enum: ANNOUNCEMENT_TYPES, default: 'general' },
    priority: { type: String, enum: ANNOUNCEMENT_PRIORITIES, default: 'normal' },
    audience: { type: String, enum: AUDIENCES, default: 'all' },
    link: { type: String, trim: true, maxlength: 2048 },
    startAt: { type: Date, default: Date.now },
    endAt: { type: Date },
  },
  { timestamps: true }
);

announcementSchema.plugin(publishablePlugin);
announcementSchema.plugin(toJSONPlugin);
announcementSchema.index({ status: 1, startAt: 1, endAt: 1 });

announcementSchema.pre('validate', function validateDates(next) {
  if (this.endAt && this.startAt && this.endAt < this.startAt) {
    this.invalidate('endAt', 'endAt must be after startAt');
  }
  next();
});

module.exports = mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
