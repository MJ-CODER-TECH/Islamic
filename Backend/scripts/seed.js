'use strict';

/**
 * Development seed script.
 *
 *   npm run seed          -> inserts a dev super admin + sample placeholder data (idempotent)
 *   npm run seed:reset    -> clears seeded collections first
 *
 * SAFETY:
 *  - Refuses to run when NODE_ENV=production unless ALLOW_PRODUCTION_SEED=true.
 *  - Sample data is clearly labelled as placeholder content. It contains no real-world
 *    organisational claims, no real leadership names and NO Quran text.
 *  - The development credentials printed below must never be used in production.
 */

const config = require('../src/config/env');
const { logger } = require('../src/config/logger');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const models = require('../src/models');
const { ROLES } = require('../src/constants/roles');

const reset = process.argv.includes('--reset');

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const seedAdmin = async () => {
  const email = config.seed.adminEmail.toLowerCase();
  let admin = await models.AdminUser.findOne({ email });
  if (admin) {
    logger.info(`Seed admin already exists: ${email}`);
    return admin;
  }
  admin = await models.AdminUser.create({
    name: 'Development Super Admin',
    email,
    passwordHash: await models.AdminUser.hashPassword(config.seed.adminPassword),
    role: ROLES.SUPER_ADMIN,
    status: 'active',
  });
  logger.info(`Created development super admin: ${email}`);
  return admin;
};

const seedIfEmpty = async (Model, docs, label) => {
  if (reset) await Model.deleteMany({});
  const count = await Model.estimatedDocumentCount();
  if (count > 0) {
    logger.info(`Skipping ${label}: collection already has ${count} document(s)`);
    return;
  }
  await Model.insertMany(docs);
  logger.info(`Seeded ${docs.length} ${label}`);
};

const run = async () => {
  if (config.isProduction && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error('Refusing to seed a production database. Set ALLOW_PRODUCTION_SEED=true to override.');
  }
  await connectDatabase();
  const admin = await seedAdmin();
  const by = { createdBy: admin._id, updatedBy: admin._id };
  const now = new Date();

  await seedIfEmpty(models.IslamicContent, [
    { title: 'Sample Article: Introduction to Placeholder Content', slug: 'sample-article-introduction', category: 'general', shortDescription: 'Placeholder article used for development only.', content: '<p>This is <strong>placeholder</strong> content. Replace it with verified material from the organisation.</p>', tags: ['sample'], status: 'published', publishedAt: now, featured: true, ...by },
    { title: 'Sample Draft Article', slug: 'sample-draft-article', category: 'general', shortDescription: 'A draft that is not visible publicly.', content: '<p>Draft placeholder.</p>', status: 'draft', ...by },
  ], 'content items');

  await seedIfEmpty(models.NewsArticle, [
    { title: 'Sample News: Development Environment Ready', slug: 'sample-news-development-environment-ready', excerpt: 'Placeholder news item.', content: '<p>Placeholder news content for development.</p>', category: 'updates', author: 'Sample Author', status: 'published', publishedAt: now, featured: true, ...by },
    { title: 'Sample News: Upcoming Placeholder Programme', slug: 'sample-news-upcoming-placeholder-programme', excerpt: 'Another placeholder.', content: '<p>Placeholder.</p>', category: 'updates', status: 'draft', ...by },
  ], 'news articles');

  await seedIfEmpty(models.Event, [
    { title: 'Sample Community Gathering', slug: 'sample-community-gathering', description: '<p>Placeholder event.</p>', startDate: daysFromNow(14), endDate: daysFromNow(14), startTime: '18:00', endTime: '21:00', location: 'Sample Hall', city: 'Sample City', organizer: 'Sample Organiser', category: 'gathering', status: 'published', publishedAt: now, featured: true, ...by },
    { title: 'Sample Past Programme', slug: 'sample-past-programme', description: '<p>Placeholder past event.</p>', startDate: daysFromNow(-30), endDate: daysFromNow(-30), city: 'Sample City', category: 'programme', status: 'published', publishedAt: daysFromNow(-40), ...by },
  ], 'events');

  await seedIfEmpty(models.Lecture, [
    { title: 'Sample Lecture One', slug: 'sample-lecture-one', speaker: 'Sample Speaker', description: '<p>Placeholder lecture.</p>', category: 'general', language: 'ur', duration: 1800, audioUrl: 'https://example.org/media/sample-lecture-one.mp3', tags: ['sample'], status: 'published', publishedAt: now, featured: true, ...by },
    { title: 'Sample Lecture Two', slug: 'sample-lecture-two', speaker: 'Sample Speaker', description: '<p>Placeholder lecture.</p>', category: 'general', language: 'en', duration: 2400, audioUrl: 'https://example.org/media/sample-lecture-two.mp3', status: 'published', publishedAt: now, ...by },
  ], 'lectures');

  await seedIfEmpty(models.Center, [
    { name: 'Sample Center North', slug: 'sample-center-north', city: 'Sample City', state: 'Sample State', country: 'Sample Country', address: '1 Placeholder Street', phone: '+00 000 000 0000', email: 'north@example.org', description: '<p>Placeholder center.</p>', status: 'active', ...by },
    { name: 'Sample Center South', slug: 'sample-center-south', city: 'Sample Town', state: 'Sample State', country: 'Sample Country', address: '2 Placeholder Avenue', status: 'active', ...by },
  ], 'centers');

  await seedIfEmpty(models.Announcement, [
    { title: 'Sample Announcement', message: 'This is a placeholder announcement visible on the website and in the app.', type: 'info', priority: 'normal', audience: 'all', startAt: now, status: 'published', publishedAt: now, ...by },
  ], 'announcements');

  // Surah metadata placeholders (numbers/names only, marked as drafts). No ayah text is seeded.
  await seedIfEmpty(models.Surah, [
    { number: 1, arabicName: 'الفاتحة', transliteration: 'Al-Fatihah', englishName: 'The Opening', revelationType: 'meccan', totalAyahs: 7, status: 'draft', metadata: { note: 'Placeholder metadata – verify against an authoritative source before publishing' }, ...by },
    { number: 112, arabicName: 'الإخلاص', transliteration: 'Al-Ikhlas', englishName: 'The Sincerity', revelationType: 'meccan', totalAyahs: 4, status: 'draft', metadata: { note: 'Placeholder metadata – verify against an authoritative source before publishing' }, ...by },
    { number: 113, arabicName: 'الفلق', transliteration: 'Al-Falaq', englishName: 'The Daybreak', revelationType: 'meccan', totalAyahs: 5, status: 'draft', metadata: { note: 'Placeholder metadata – verify against an authoritative source before publishing' }, ...by },
    { number: 114, arabicName: 'الناس', transliteration: 'An-Nas', englishName: 'Mankind', revelationType: 'meccan', totalAyahs: 6, status: 'draft', metadata: { note: 'Placeholder metadata – verify against an authoritative source before publishing' }, ...by },
  ], 'surah metadata records');

  if (reset) await models.WebsiteSection.deleteMany({});
  const websiteDefaults = {
    homepage: { heroTitle: 'Sunni Dawate Islami', heroSubtitle: 'Placeholder subtitle – edit from the admin panel.', showLatestNews: true, showUpcomingEvents: true, showFeaturedLectures: true, showFeaturedContent: true },
    navigation: { items: [{ label: 'Home', url: '/', order: 0 }, { label: 'About', url: '/about', order: 1 }, { label: 'Lectures', url: '/lectures', order: 2 }, { label: 'Events', url: '/events', order: 3 }, { label: 'News', url: '/news', order: 4 }, { label: 'Contact', url: '/contact', order: 5 }] },
    footer: { aboutText: 'Placeholder footer text.', copyrightText: `© ${new Date().getFullYear()} Sunni Dawate Islami` },
    seo: { siteName: 'Sunni Dawate Islami', defaultTitle: 'Sunni Dawate Islami', titleTemplate: '%s | Sunni Dawate Islami', defaultDescription: 'Placeholder description – edit from the admin panel.' },
    about: { title: 'About Us', content: '<p>Placeholder about content – to be provided by the organisation.</p>' },
    mission: { title: 'Our Mission', content: '<p>Placeholder mission statement.</p>' },
    vision: { title: 'Our Vision', content: '<p>Placeholder vision statement.</p>' },
    values: { title: 'Our Values', items: [] },
    leadership: { title: 'Leadership', intro: 'Leadership profiles will be added by the organisation.', members: [] },
    contact: { email: 'info@example.org', phone: '+00 000 000 0000', address: 'Placeholder address', contactFormEnabled: true },
  };
  for (const [key, data] of Object.entries(websiteDefaults)) {
    // eslint-disable-next-line no-await-in-loop
    await models.WebsiteSection.updateOne({ key }, { $setOnInsert: { key, data, updatedBy: admin._id } }, { upsert: true });
  }
  logger.info('Website sections initialised (existing sections untouched)');

  if (reset) await models.AppSettings.deleteMany({});
  await models.AppSettings.updateOne(
    { key: 'default' },
    {
      $setOnInsert: {
        key: 'default',
        homeSections: [
          { key: 'announcements', title: 'Announcements', type: 'announcements', order: 0, itemLimit: 3 },
          { key: 'banners', title: 'Highlights', type: 'banners', order: 1, itemLimit: 5 },
          { key: 'featured_lectures', title: 'Featured Lectures', type: 'featured_lectures', order: 2, itemLimit: 5 },
          { key: 'featured_events', title: 'Upcoming Events', type: 'featured_events', order: 3, itemLimit: 5 },
          { key: 'latest_news', title: 'Latest News', type: 'latest_news', order: 4, itemLimit: 5 },
          { key: 'featured_content', title: 'Featured Content', type: 'featured_content', order: 5, itemLimit: 5 },
        ],
        latestVersion: { android: '1.0.0', ios: '1.0.0' },
        minimumSupportedVersion: { android: '1.0.0', ios: '1.0.0' },
        updatedBy: admin._id,
      },
    },
    { upsert: true }
  );
  logger.info('App settings initialised');

  // eslint-disable-next-line no-console
  console.log('\n==============================================================');
  console.log(' Development seed completed');
  console.log(` Admin email    : ${config.seed.adminEmail}`);
  console.log(` Admin password : ${config.seed.adminPassword}`);
  console.log(' These credentials are for local development ONLY.');
  console.log(' Change SEED_ADMIN_* in .env and never reuse them in production.');
  console.log('==============================================================\n');
};

run()
  .then(async () => {
    await disconnectDatabase();
    process.exit(0);
  })
  .catch(async (err) => {
    logger.error('Seed failed', { message: err.message });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
