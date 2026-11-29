// ─────────────────────────────────────────────────────────────
// Media library data (PLACEHOLDER visuals — final media will be
// served from the media library / API):
//   GET /api/media?type=photo|video
//   GET /api/media/:id
// ─────────────────────────────────────────────────────────────

export const photos = [
  { id: 'ph-01', type: 'photo', title: 'Friday Prayer at the Main Center', date: '2026-05-30', category: 'Prayer', location: 'Main Center' },
  { id: 'ph-02', type: 'photo', title: 'Children\'s Quran Circle — End of Term', date: '2026-05-24', category: 'Education', location: 'Education Wing' },
  { id: 'ph-03', type: 'photo', title: 'Seerah Conference Exhibition Hall', date: '2026-02-14', category: 'Events', location: 'Grand Convention Center' },
  { id: 'ph-04', type: 'photo', title: 'Volunteers at the Winter Food Drive', date: '2026-01-25', category: 'Community', location: 'Main Center' },
  { id: 'ph-05', type: 'photo', title: 'Sisters Halaqa — Fiqh of Worship', date: '2026-04-11', category: 'Education', location: 'Sisters Wing' },
  { id: 'ph-06', type: 'photo', title: 'Youth Outdoor Day', date: '2026-04-18', category: 'Youth', location: 'Green Valley' },
  { id: 'ph-07', type: 'photo', title: 'Calligraphy Exhibition', date: '2026-02-15', category: 'Events', location: 'Grand Convention Center' },
  { id: 'ph-08', type: 'photo', title: 'Iftar Gathering — Ramadan', date: '2026-03-20', category: 'Community', location: 'All Centers' },
];

export const videos = [
  { id: 'vd-01', type: 'video', title: 'The Light of Surah Al-Kahf', date: '2026-06-10', category: 'Tafsir', duration: 1860, speaker: 'Resident Scholar' },
  { id: 'vd-02', type: 'video', title: 'Seerah: The Prophet ﷺ in Makkah — Episode 1', date: '2026-06-01', category: 'Seerah', duration: 2520, speaker: 'Senior Teacher' },
  { id: 'vd-03', type: 'video', title: 'How to Establish the Night Prayer', date: '2026-05-20', category: 'Spirituality', duration: 1500, speaker: 'Resident Scholar' },
  { id: 'vd-04', type: 'video', title: 'The Rights of Parents in Islam', date: '2026-05-08', category: 'Family', duration: 2100, speaker: 'Guest Scholar' },
  { id: 'vd-05', type: 'video', title: 'Recitation: Surah Ar-Rahman', date: '2026-04-26', category: 'Recitation', duration: 480, speaker: 'Qari (Reciter)' },
  { id: 'vd-06', type: 'video', title: 'Youth Q&A: Purpose, Patience & Prayer', date: '2026-04-15', category: 'Youth', duration: 2700, speaker: 'Resident Scholar' },
];

export const allMedia = [...photos, ...videos];

export function getMediaById(id) {
  return allMedia.find((m) => m.id === id) || null;
}

export const mediaCategories = ['All', 'Prayer', 'Education', 'Events', 'Community', 'Youth', 'Tafsir', 'Seerah', 'Spirituality', 'Family', 'Recitation'];
