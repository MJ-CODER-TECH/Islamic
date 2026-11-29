// ─────────────────────────────────────────────────────────────
// Events data (PLACEHOLDER). Replace with:
//   GET /api/events?status=upcoming|past
//   GET /api/events/:id
// ─────────────────────────────────────────────────────────────

export const events = [
  {
    id: 'eid-al-adha-gathering',
    slug: 'eid-al-adha-gathering',
    title: 'Eid al-Adha Community Gathering',
    category: 'Community',
    date: '2026-07-19T09:00:00',
    endDate: '2026-07-19T13:00:00',
    location: 'Main Center Hall — 1 Central Avenue',
    excerpt: 'A morning of prayer, reflection and togetherness marking Eid al-Adha, followed by a community breakfast.',
    description:
      'Join the community for the Eid al-Adha prayer and a morning of gratitude. The gathering includes the Eid prayer, a short reflective address on the spirit of sacrifice, and a shared breakfast for families. Children\'s activities will be available in the adjoining hall. All are welcome — no registration required for attendance, but volunteers are appreciated.',
    schedule: [
      { time: '2026-07-19T09:00:00', title: 'Eid Prayer' },
      { time: '2026-07-19T10:00:00', title: 'Reflective Address' },
      { time: '2026-07-19T10:45:00', title: 'Community Breakfast' },
      { time: '2026-07-19T12:30:00', title: 'Family Activities' },
    ],
    featured: true,
  },
  {
    id: 'summer-tafsir-intensive',
    slug: 'summer-tafsir-intensive',
    title: 'Summer Tafsir Intensive: Surah Al-Kahf',
    category: 'Education',
    date: '2026-07-06T19:30:00',
    endDate: '2026-07-24T21:00:00',
    location: 'Al-Noor Lecture Hall & Online',
    excerpt: 'A three-week deep study of Surah Al-Kahf — its stories, lessons and light for our time.',
    description:
      'This intensive course studies Surah Al-Kahf verse by verse, drawing on classical commentaries and connecting the surah\'s four great stories — the People of the Cave, the owner of the two gardens, Musa and Al-Khidr, and Dhul-Qarnayn — to the challenges of modern life. Sessions run three evenings per week and are streamed online for distance students.',
    schedule: [
      { time: '2026-07-06T19:30:00', title: 'Virtues & Introduction' },
      { time: '2026-07-13T19:30:00', title: 'The People of the Cave' },
      { time: '2026-07-20T19:30:00', title: 'Parables of Wealth' },
    ],
    featured: true,
  },
  {
    id: 'seerah-conference-2026',
    slug: 'seerah-conference-2026',
    title: 'Annual Seerah Conference 2026',
    category: 'Conference',
    date: '2026-08-15T10:00:00',
    endDate: '2026-08-16T18:00:00',
    location: 'Grand Convention Center — 45 Riverside Boulevard',
    excerpt: 'Two days of lectures, panels and workshops exploring the life and legacy of the Prophet ﷺ.',
    description:
      'Our annual Seerah conference brings together scholars, teachers and families for two days of study and reflection on the life of the Prophet Muhammad ﷺ. The program includes keynote addresses, parallel workshop tracks for youth and sisters, an exhibition of Islamic calligraphy, and a dedicated children\'s program. Early registration is recommended as seating is limited.',
    schedule: [
      { time: '2026-08-15T10:00:00', title: 'Opening & Keynote' },
      { time: '2026-08-15T14:00:00', title: 'Workshop Tracks' },
      { time: '2026-08-16T10:00:00', title: 'Panel: Lessons for Our Time' },
      { time: '2026-08-16T16:30:00', title: 'Closing Remarks' },
    ],
    featured: true,
  },
  {
    id: 'youth-halaqa-camp',
    slug: 'youth-halaqa-camp',
    title: 'Youth Halaqa & Outdoor Day',
    category: 'Youth',
    date: '2026-07-26T08:30:00',
    endDate: '2026-07-26T17:00:00',
    location: 'Green Valley Retreat Grounds',
    excerpt: 'A day of halaqa, team activities and reflection for young people aged 14–18.',
    description:
      'A full-day program for youth combining a morning halaqa on finding purpose, outdoor team activities, and an evening reflection circle. Transport is provided from the main center. Places are limited to 60 participants and registration is required.',
    schedule: [
      { time: '2026-07-26T08:30:00', title: 'Departure from Main Center' },
      { time: '2026-07-26T10:00:00', title: 'Morning Halaqa' },
      { time: '2026-07-26T13:00:00', title: 'Lunch & Team Activities' },
      { time: '2026-07-26T16:00:00', title: 'Reflection Circle' },
    ],
    featured: false,
  },
  {
    id: 'sisters-fiql-of-worship',
    slug: 'sisters-fiqh-of-worship',
    title: 'Sisters Circle: Fiqh of Worship',
    category: 'Education',
    date: '2026-07-11T10:30:00',
    endDate: '2026-07-11T12:00:00',
    location: 'Sisters Wing — Main Center',
    excerpt: 'A weekly sisters circle covering purification, prayer and fasting in everyday life.',
    description:
      'A welcoming weekly circle for sisters studying the fiqh of worship in a supportive environment. This session focuses on practical questions of purification and prayer, with time for confidential Q&A. Children are welcome in the adjoining playroom.',
    schedule: [{ time: '2026-07-11T10:30:00', title: 'Lesson & Q&A' }],
    featured: false,
  },
  {
    id: 'ramadan-food-drive',
    slug: 'ramadan-food-drive',
    title: 'Community Food Drive — Year Round',
    category: 'Community',
    date: '2026-09-05T10:00:00',
    endDate: '2026-09-05T15:00:00',
    location: 'All Community Centers',
    excerpt: 'Supporting families in need with food packages distributed across all our centers.',
    description:
      'Our food drive continues year round, with a major distribution day each quarter. Volunteers sort and pack halal food parcels, which are then delivered to families across the city. You can participate by donating non-perishable goods, volunteering at the packing day, or joining the delivery team.',
    schedule: [
      { time: '2026-09-05T10:00:00', title: 'Volunteer Arrival & Sorting' },
      { time: '2026-09-05T13:00:00', title: 'Distribution Begins' },
    ],
    featured: false,
  },
  {
    id: 'winter-quran-camp',
    slug: 'winter-quran-camp',
    title: 'Winter Quran Camp for Children',
    category: 'Family',
    date: '2026-12-27T09:00:00',
    endDate: '2026-12-30T13:00:00',
    location: 'Main Center — Education Wing',
    excerpt: 'A four-day winter camp for children aged 7–12: recitation, stories and memorization.',
    description:
      'A structured winter camp for children combining Quran recitation practice, stories of the prophets, arts and crafts, and daily memorization targets. Led by qualified teachers with small class sizes. Registration opens in November and places are limited.',
    schedule: [
      { time: '2026-12-27T09:00:00', title: 'Camp Opens' },
      { time: '2026-12-30T12:30:00', title: 'Closing Ceremony' },
    ],
    featured: false,
  },
  {
    id: 'annual-fundraising-dinner',
    slug: 'annual-fundraising-dinner',
    title: 'Annual Fundraising & Community Dinner',
    category: 'Community',
    date: '2026-03-14T18:30:00',
    endDate: '2026-03-14T22:00:00',
    location: 'Grand Convention Center — 45 Riverside Boulevard',
    excerpt: 'An evening of gratitude, reflection and support for our community programs.',
    description:
      'Our annual dinner brings the community together to celebrate the year\'s achievements and raise support for education, welfare and new center projects. The evening includes a three-course dinner, a short program, and presentations from the leadership team.',
    schedule: [
      { time: '2026-03-14T18:30:00', title: 'Reception' },
      { time: '2026-03-14T19:30:00', title: 'Dinner & Program' },
    ],
    featured: false,
  },
  {
    id: 'new-year-quran-program',
    slug: 'new-year-quran-program',
    title: 'New Year Quran Program',
    category: 'Spiritual',
    date: '2026-01-10T05:00:00',
    endDate: '2026-01-10T07:00:00',
    location: 'All Community Centers',
    excerpt: 'Begin the new year with Fajr prayer, collective recitation and a light breakfast.',
    description:
      'A beloved tradition: beginning the new calendar year with Fajr prayer in congregation, followed by collective recitation of the Quran and a shared breakfast. A short reflection sets intentions for the year ahead. All centers take part simultaneously.',
    schedule: [
      { time: '2026-01-10T05:00:00', title: 'Fajr Prayer' },
      { time: '2026-01-10T06:00:00', title: 'Collective Recitation & Breakfast' },
    ],
    featured: false,
  },
];

export const featuredEvents = events.filter((e) => e.featured);

export function getEventBySlug(slug) {
  return events.find((e) => e.slug === slug) || null;
}

export function getUpcomingEvents() {
  return events
    .filter((e) => new Date(e.date).getTime() >= Date.now())
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

export function getPastEvents() {
  return events
    .filter((e) => new Date(e.date).getTime() < Date.now())
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}
