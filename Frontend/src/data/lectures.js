// ─────────────────────────────────────────────────────────────
// Lectures / audio data (PLACEHOLDER — audio streams will be
// served from the API):
//   GET /api/lectures
//   GET /api/lectures/:id
//   GET /api/audio
// ─────────────────────────────────────────────────────────────

export const lectures = [
  {
    id: 'tafsir-kahf-1',
    slug: 'tafsir-kahf-1',
    title: 'Tafsir of Surah Al-Kahf: The People of the Cave',
    speaker: 'Resident Scholar',
    category: 'Tafsir',
    duration: 3120,
    date: '2026-06-06',
    series: 'Summer Tafsir Intensive',
    description: 'The opening of Surah Al-Kahf and the story of the young believers who sought refuge in the cave — a lesson on conviction, patience and divine protection.',
  },
  {
    id: 'seerah-makkah-1',
    slug: 'seerah-makkah-1',
    title: 'Seerah: The Prophet ﷺ in Makkah — The Early Years',
    speaker: 'Senior Teacher',
    category: 'Seerah',
    duration: 2580,
    date: '2026-05-30',
    series: 'Seerah Series',
    description: 'The birth, upbringing and character of the Prophet ﷺ before the revelation — lessons in trustworthiness, mercy and contemplation.',
  },
  {
    id: 'purification-heart',
    slug: 'purification-heart',
    title: 'Purification of the Heart: Envy and Arrogance',
    speaker: 'Resident Scholar',
    category: 'Spirituality',
    duration: 2880,
    date: '2026-05-23',
    series: 'Purification Series',
    description: 'The diseases of the heart and their cures — how envy and arrogance take root, and how the Quran and sunnah uproot them.',
  },
  {
    id: 'rights-of-parents',
    slug: 'rights-of-parents',
    title: 'The Rights of Parents',
    speaker: 'Guest Scholar',
    category: 'Family',
    duration: 2160,
    date: '2026-05-16',
    series: 'Family Matters',
    description: 'The unique status of parents in Islam — kindness, service and patience, even in difficulty.',
  },
  {
    id: 'fiqh-fasting',
    slug: 'fiqh-fasting',
    title: 'Fiqh of Fasting: Rules and Spirit',
    speaker: 'Senior Teacher',
    category: 'Fiqh',
    duration: 2460,
    date: '2026-05-09',
    series: 'Fiqh Essentials',
    description: 'The obligations, sunnahs and manners of fasting — beyond abstention to a fast that transforms the heart.',
  },
  {
    id: 'excellence-dhikr',
    slug: 'excellence-dhikr',
    title: 'The Excellence of Dhikr',
    speaker: 'Resident Scholar',
    category: 'Spirituality',
    duration: 1980,
    date: '2026-04-25',
    series: 'Purification Series',
    description: 'The remembrance of Allah as the life of the heart — the adhkar of morning and evening, and the state of presence.',
  },
  {
    id: 'stories-prophets-ayyub',
    slug: 'stories-prophets-ayyub',
    title: 'Stories of the Prophets: Ayyub (AS) and Patience',
    speaker: 'Guest Scholar',
    category: 'Seerah',
    duration: 2280,
    date: '2026-04-18',
    series: 'Stories of the Prophets',
    description: 'The remarkable patience of Prophet Ayyub (AS) — when gratitude outlasts every trial.',
  },
  {
    id: 'youth-purpose',
    slug: 'youth-purpose',
    title: 'Youth Q&A: Purpose, Patience & Prayer',
    speaker: 'Resident Scholar',
    category: 'Youth',
    duration: 2640,
    date: '2026-04-11',
    series: 'Youth Circle',
    description: 'An open youth session on finding purpose, navigating social pressure, and building a life of prayer.',
  },
  {
    id: 'night-prayer',
    slug: 'night-prayer',
    title: 'How to Establish the Night Prayer',
    speaker: 'Senior Teacher',
    category: 'Spirituality',
    duration: 1740,
    date: '2026-03-28',
    series: 'Purification Series',
    description: 'A practical guide to tahajjud — its virtues, its method, and how to make it a lasting habit.',
  },
  {
    id: 'recitation-rahman',
    slug: 'recitation-rahman',
    title: 'Recitation: Surah Ar-Rahman',
    speaker: 'Qari (Reciter)',
    category: 'Tafsir',
    duration: 540,
    date: '2026-03-21',
    series: 'Recitation',
    description: 'A reflective recitation of Surah Ar-Rahman — "So which of the favors of your Lord will you deny?"',
  },
];

export function getLectureBySlug(slug) {
  return lectures.find((l) => l.slug === slug) || null;
}
