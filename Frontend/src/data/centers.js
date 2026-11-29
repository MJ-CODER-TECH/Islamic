// ─────────────────────────────────────────────────────────────
// Centers data (PLACEHOLDER — real center records will be served
// from the admin panel via the API):
//   GET /api/centers?city=...
//   GET /api/centers/:id
// ─────────────────────────────────────────────────────────────

export const centers = [
  {
    id: 'ctr-main',
    name: 'Main Center',
    city: 'Central District',
    address: '1 Central Avenue, Community District',
    phone: '+1 (000) 000-0000',
    email: 'main@sunnidawateislami.org',
    hours: 'Daily · Fajr to Isha',
    services: ['Daily Prayers', 'Weekend School', 'Lecture Hall', 'Funeral Services'],
  },
  {
    id: 'ctr-north',
    name: 'North Center',
    city: 'Northside',
    address: '88 Garden Road, Northside',
    phone: '+1 (000) 000-0001',
    email: 'north@sunnidawateislami.org',
    hours: 'Daily · Fajr to Isha',
    services: ['Daily Prayers', 'Quran Classes', 'Sisters Circle'],
  },
  {
    id: 'ctr-east',
    name: 'East Center',
    city: 'Eastfield',
    address: '12 Riverside Walk, Eastfield',
    phone: '+1 (000) 000-0002',
    email: 'east@sunnidawateislami.org',
    hours: 'Daily · Fajr to Isha',
    services: ['Daily Prayers', 'Youth Programs', 'Food Drive'],
  },
  {
    id: 'ctr-west',
    name: 'West Center',
    city: 'Westbrook',
    address: '55 Hill Street, Westbrook',
    phone: '+1 (000) 000-0003',
    email: 'west@sunnidawateislami.org',
    hours: 'Daily · Fajr to Isha',
    services: ['Daily Prayers', 'Weekend School', 'New Muslim Support'],
  },
  {
    id: 'ctr-south',
    name: 'South Center',
    city: 'Southgate',
    address: '230 Market Avenue, Southgate',
    phone: '+1 (000) 000-0004',
    email: 'south@sunnidawateislami.org',
    hours: 'Daily · Fajr to Isha',
    services: ['Daily Prayers', 'Family Counseling', 'Lecture Hall'],
  },
  {
    id: 'ctr-bradford',
    name: 'Bradford Center',
    city: 'Bradford',
    address: '7 Mill Lane, Bradford',
    phone: '+1 (000) 000-0005',
    email: 'bradford@sunnidawateislami.org',
    hours: 'Daily · Fajr to Isha',
    services: ['Daily Prayers', 'Quran Classes', 'Community Kitchen'],
  },
];

export const centerCities = ['All Cities', ...new Set(centers.map((c) => c.city))];

export function getCenterById(id) {
  return centers.find((c) => c.id === id) || null;
}
