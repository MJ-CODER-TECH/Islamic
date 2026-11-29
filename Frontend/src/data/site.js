// ─────────────────────────────────────────────────────────────
// Central site configuration.
// Organization-specific values marked as PLACEHOLDER are to be
// replaced from the admin panel / organization records.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: 'Sunni Dawate Islami',
  nameArabic: 'سنی دعوت اسلامی',
  tagline: 'Connecting Hearts Through Faith and Knowledge',
  description:
    'Sunni Dawate Islami is an Islamic organization dedicated to sharing authentic Quranic knowledge, facilitating worship, and serving communities through education, outreach and compassion.',
  email: 'info@sunnidawateislami.org', // PLACEHOLDER
  phone: '+1 (000) 000-0000', // PLACEHOLDER
  address: '1 Central Avenue, Community District', // PLACEHOLDER
  hours: 'Monday – Saturday · 9:00 AM – 9:00 PM', // PLACEHOLDER
  established: '1998', // PLACEHOLDER — illustrative, to be confirmed
  social: [
    { label: 'Facebook', icon: 'facebook', href: 'https://facebook.com' },
    { label: 'Instagram', icon: 'instagram', href: 'https://instagram.com' },
    { label: 'YouTube', icon: 'youtube', href: 'https://youtube.com' },
    { label: 'X (Twitter)', icon: 'twitter', href: 'https://x.com' },
  ],
};

export const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Quran', to: '/quran' },
  { label: 'Books', to: '/books' },
  { label: 'Events', to: '/events' },
  { label: 'Media', to: '/media' },
  { label: 'Updates', to: '/updates' },
  { label: 'Centers', to: '/centers' },
  { label: 'Contact', to: '/contact' },
];

export const quickAccess = [
  {
    id: 'quran',
    title: 'Quran',
    description: 'Read the Holy Quran and browse all 114 surahs.',
    icon: 'book',
    to: '/quran',
    cta: 'Open the Quran',
  },
  {
    id: 'lectures',
    title: 'Lectures',
    description: 'Listen to tafsir, seerah and lessons from our teachers.',
    icon: 'headphones',
    to: '/lectures',
    cta: 'Listen now',
  },
  {
    id: 'events',
    title: 'Events',
    description: 'Join conferences, classes and community gatherings.',
    icon: 'calendar',
    to: '/events',
    cta: 'View events',
  },
  {
    id: 'content',
    title: 'Islamic Content',
    description: 'Articles, videos and authentic educational resources.',
    icon: 'scroll',
    to: '/media',
    cta: 'Explore content',
  },
];

// PLACEHOLDER — illustrative impact figures, to be replaced from the admin panel.
export const impactStats = [
  { value: '25+', label: 'Years of Service' },
  { value: '40+', label: 'Community Centers' },
  { value: '500+', label: 'Weekly Classes' },
  { value: '120+', label: 'Cities Reached' },
];

export const values = [
  {
    id: 'authenticity',
    title: 'Authenticity',
    description: 'Knowledge rooted in the Quran and Sunnah, presented with clarity and care.',
  },
  {
    id: 'compassion',
    title: 'Compassion',
    description: 'Serving every person with dignity, mercy and sincere concern for their wellbeing.',
  },
  {
    id: 'community',
    title: 'Community',
    description: 'Building connected neighborhoods where faith is lived together, not alone.',
  },
  {
    id: 'excellence',
    title: 'Excellence',
    description: 'Pursuing ihsan in everything — from teaching to the technology that serves it.',
  },
  {
    id: 'education',
    title: 'Education',
    description: 'Making sacred knowledge accessible to every generation, in every language.',
  },
  {
    id: 'service',
    title: 'Service',
    description: 'Faith in action — outreach, welfare and support for those in need.',
  },
];

export const appFeatures = [
  {
    id: 'quran-offline',
    title: 'Quran, On and Offline',
    description: 'Read the mushaf and browse surahs even without an internet connection.',
    icon: 'book',
  },
  {
    id: 'prayer-times',
    title: 'Prayer Times',
    description: 'Accurate salah times and notifications for your location.',
    icon: 'clock',
  },
  {
    id: 'lectures',
    title: 'Lectures & Audio',
    description: 'A growing library of tafsir, seerah and reminder lectures.',
    icon: 'headphones',
  },
  {
    id: 'events',
    title: 'Events & Programs',
    description: 'Register for programs and keep a personal schedule of activities.',
    icon: 'calendar',
  },
  {
    id: 'centers',
    title: 'Find a Center',
    description: 'Locate Sunni Dawate Islami centers and their services near you.',
    icon: 'map',
  },
  {
    id: 'updates',
    title: 'Updates & Announcements',
    description: 'Important announcements delivered straight to your device.',
    icon: 'bell',
  },
];

export const mediaTabs = [
  { id: 'photos', label: 'Photos' },
  { id: 'videos', label: 'Videos' },
  { id: 'audio', label: 'Audio' },
];

export const eventCategories = ['Spiritual', 'Education', 'Community', 'Conference', 'Family', 'Youth'];

export const newsCategories = ['Organization', 'Islamic Knowledge', 'Events', 'Announcements', 'Community'];

export const lectureCategories = ['Tafsir', 'Seerah', 'Fiqh', 'Spirituality', 'Family', 'Youth'];
