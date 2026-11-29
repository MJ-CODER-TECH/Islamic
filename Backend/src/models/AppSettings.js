'use strict';

const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const HOME_SECTION_TYPES = ['featured_content', 'featured_lectures', 'featured_events', 'latest_news', 'announcements', 'banners', 'quran', 'centers', 'custom'];

const homeSectionSchema = new Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 50 },
    title: { type: String, trim: true, maxlength: 100 },
    type: { type: String, enum: HOME_SECTION_TYPES, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    itemLimit: { type: Number, default: 5, min: 1, max: 20 },
  },
  { _id: false }
);

const bannerSchema = new Schema(
  {
    title: { type: String, trim: true, maxlength: 120 },
    imageUrl: { type: String, required: true, trim: true, maxlength: 2048 },
    linkUrl: { type: String, trim: true, maxlength: 2048 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    startAt: { type: Date },
    endAt: { type: Date },
  },
  { _id: false }
);

const versionSchema = new Schema({ android: { type: String, trim: true, maxlength: 20 }, ios: { type: String, trim: true, maxlength: 20 } }, { _id: false });

const appSettingsSchema = new Schema(
  {
    key: { type: String, default: 'default', unique: true },
    homeSections: { type: [homeSectionSchema], default: [] },
    featuredContent: { type: [{ type: Schema.Types.ObjectId, ref: 'IslamicContent' }], default: [] },
    featuredLectures: { type: [{ type: Schema.Types.ObjectId, ref: 'Lecture' }], default: [] },
    featuredEvents: { type: [{ type: Schema.Types.ObjectId, ref: 'Event' }], default: [] },
    banners: { type: [bannerSchema], default: [] },
    latestVersion: { type: versionSchema, default: () => ({}) },
    minimumSupportedVersion: { type: versionSchema, default: () => ({}) },
    forceUpdate: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, trim: true, maxlength: 500 },
    playStoreUrl: { type: String, trim: true, maxlength: 2048 },
    appStoreUrl: { type: String, trim: true, maxlength: 2048 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true, minimize: false }
);

appSettingsSchema.plugin(toJSONPlugin);
appSettingsSchema.statics.HOME_SECTION_TYPES = HOME_SECTION_TYPES;

module.exports = mongoose.models.AppSettings || mongoose.model('AppSettings', appSettingsSchema);
