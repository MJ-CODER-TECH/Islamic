'use strict';

const mongoose = require('mongoose');
const { EVENT_STATUS_VALUES } = require('../constants/statuses');
const toJSONPlugin = require('./plugins/toJSON.plugin');
const publishablePlugin = require('./plugins/publishable.plugin');

const { Schema } = mongoose;

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const eventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    description: { type: String, default: '' },
    image: { type: String, trim: true, maxlength: 2048 },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, index: true },
    startTime: { type: String, match: TIME_REGEX },
    endTime: { type: String, match: TIME_REGEX },
    location: { type: String, trim: true, maxlength: 200 },
    address: { type: String, trim: true, maxlength: 500 },
    city: { type: String, trim: true, maxlength: 100, index: true },
    organizer: { type: String, trim: true, maxlength: 150 },
    category: { type: String, trim: true, lowercase: true, maxlength: 60, index: true },
    registrationUrl: { type: String, trim: true, maxlength: 2048 },
  },
  { timestamps: true }
);

eventSchema.plugin(publishablePlugin, { statuses: EVENT_STATUS_VALUES });
eventSchema.plugin(toJSONPlugin);
eventSchema.index({ title: 'text', description: 'text', location: 'text', city: 'text' }, { weights: { title: 10, city: 5, location: 5, description: 1 }, name: 'event_text_search', language_override: 'textIndexLanguage' });

eventSchema.pre('validate', function validateDates(next) {
  if (this.endDate && this.startDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'endDate must be on or after startDate');
  }
  next();
});

module.exports = mongoose.models.Event || mongoose.model('Event', eventSchema);
