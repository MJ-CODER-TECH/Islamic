/**
 * PLACEHOLDER DATA ONLY.
 * None of the records below represent real Sunni Dawate Islami information.
 * They exist purely so the CMS UI can be reviewed before the REST API exists.
 * Delete this file once `VITE_API_BASE_URL` points to the live backend.
 */

const iso = (daysFromNow = 0, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

export const surahs = [
  { id: 1, number: 1, arabicName: "الفاتحة", transliteration: "Al-Fatihah", englishName: "The Opening", ayahCount: 7, revelation: "Meccan", status: "published", updatedAt: iso(-3) },
  { id: 2, number: 2, arabicName: "البقرة", transliteration: "Al-Baqarah", englishName: "The Cow", ayahCount: 286, revelation: "Medinan", status: "published", updatedAt: iso(-8) },
  { id: 3, number: 3, arabicName: "آل عمران", transliteration: "Ali 'Imran", englishName: "Family of Imran", ayahCount: 200, revelation: "Medinan", status: "published", updatedAt: iso(-12) },
  { id: 4, number: 4, arabicName: "النساء", transliteration: "An-Nisa", englishName: "The Women", ayahCount: 176, revelation: "Medinan", status: "draft", updatedAt: iso(-15) },
  { id: 5, number: 5, arabicName: "المائدة", transliteration: "Al-Ma'idah", englishName: "The Table Spread", ayahCount: 120, revelation: "Medinan", status: "published", updatedAt: iso(-20) },
  { id: 6, number: 6, arabicName: "الأنعام", transliteration: "Al-An'am", englishName: "The Cattle", ayahCount: 165, revelation: "Meccan", status: "published", updatedAt: iso(-22) },
  { id: 7, number: 7, arabicName: "الأعراف", transliteration: "Al-A'raf", englishName: "The Heights", ayahCount: 206, revelation: "Meccan", status: "draft", updatedAt: iso(-25) },
  { id: 8, number: 8, arabicName: "الأنفال", transliteration: "Al-Anfal", englishName: "The Spoils of War", ayahCount: 75, revelation: "Medinan", status: "published", updatedAt: iso(-28) },
  { id: 9, number: 9, arabicName: "التوبة", transliteration: "At-Tawbah", englishName: "The Repentance", ayahCount: 129, revelation: "Medinan", status: "published", updatedAt: iso(-30) },
  { id: 10, number: 10, arabicName: "يونس", transliteration: "Yunus", englishName: "Jonah", ayahCount: 109, revelation: "Meccan", status: "disabled", updatedAt: iso(-31) },
  { id: 11, number: 11, arabicName: "هود", transliteration: "Hud", englishName: "Hud", ayahCount: 123, revelation: "Meccan", status: "published", updatedAt: iso(-33) },
  { id: 12, number: 12, arabicName: "يوسف", transliteration: "Yusuf", englishName: "Joseph", ayahCount: 111, revelation: "Meccan", status: "published", updatedAt: iso(-35) },
];

export const ayahs = [
  { id: "a1", surahId: 1, number: 1, arabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", translation: "In the name of Allah, the Entirely Merciful, the Especially Merciful.", transliteration: "Bismillahir Rahmanir Raheem", status: "published" },
  { id: "a2", surahId: 1, number: 2, arabic: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", translation: "[All] praise is [due] to Allah, Lord of the worlds.", transliteration: "Alhamdu lillahi rabbil 'alameen", status: "published" },
  { id: "a3", surahId: 1, number: 3, arabic: "الرَّحْمَٰنِ الرَّحِيمِ", translation: "The Entirely Merciful, the Especially Merciful.", transliteration: "Ar-Rahmanir-Raheem", status: "published" },
  { id: "a4", surahId: 1, number: 4, arabic: "مَالِكِ يَوْمِ الدِّينِ", translation: "Sovereign of the Day of Recompense.", transliteration: "Maliki yawmid-deen", status: "draft" },
];

export const quranPdfs = [
  {
    id: "pdf_1",
    title: "Quran Majeed — Full PDF (placeholder)",
    description: "Placeholder record. Upload the approved PDF file once available. This file is intended to be bundled offline inside the mobile application.",
    version: "1.0.0",
    fileName: "quran-majeed-placeholder.pdf",
    fileSize: 48234567,
    status: "published",
    enabled: true,
    uploadedAt: iso(-40),
  },
  {
    id: "pdf_2",
    title: "Quran Majeed — 16 Line Edition (placeholder)",
    description: "Placeholder record for an alternate edition.",
    version: "0.9.2",
    fileName: "quran-16-line-placeholder.pdf",
    fileSize: 61234567,
    status: "draft",
    enabled: false,
    uploadedAt: iso(-70),
  },
];

export const islamicContent = [
  { id: "ic_1", title: "Placeholder: Introduction to Aqeedah", arabicTitle: "مقدمة في العقيدة", description: "Placeholder description for an educational article.", category: "Aqeedah", author: "Placeholder Author", tags: ["basics", "belief"], status: "published", featured: true, publishDate: iso(-5), channels: ["website", "app"], cover: null },
  { id: "ic_2", title: "Placeholder: The Manners of Dua", arabicTitle: "آداب الدعاء", description: "Placeholder description for an educational article.", category: "Duas & Azkar", author: "Placeholder Author", tags: ["dua", "adab"], status: "published", featured: false, publishDate: iso(-9), channels: ["website", "app"], cover: null },
  { id: "ic_3", title: "Placeholder: Fiqh of Purity", arabicTitle: "فقه الطهارة", description: "Placeholder description for an educational article.", category: "Fiqh", author: "Placeholder Author", tags: ["taharah"], status: "draft", featured: false, publishDate: null, channels: ["website"], cover: null },
  { id: "ic_4", title: "Placeholder: Seerah Study Notes", arabicTitle: "سيرة", description: "Placeholder description for an educational article.", category: "Seerah", author: "Placeholder Author", tags: ["seerah"], status: "archived", featured: false, publishDate: iso(-60), channels: ["app"], cover: null },
];

export const lectures = [
  { id: "lec_1", title: "Placeholder Lecture: Importance of Knowledge", speaker: "Placeholder Speaker", description: "Placeholder lecture description.", category: "General", language: "Urdu", duration: 2460, tags: ["ilm"], status: "published", featured: true, publishDate: iso(-2), audioFile: "placeholder-lecture-1.mp3", thumbnail: null, channels: ["website", "app"] },
  { id: "lec_2", title: "Placeholder Lecture: Akhlaq in Daily Life", speaker: "Placeholder Speaker", description: "Placeholder lecture description.", category: "Akhlaq", language: "English", duration: 1820, tags: ["akhlaq"], status: "published", featured: false, publishDate: iso(-6), audioFile: "placeholder-lecture-2.mp3", thumbnail: null, channels: ["website", "app"] },
  { id: "lec_3", title: "Placeholder Lecture: Tafseer Session", speaker: "Placeholder Speaker", description: "Placeholder lecture description.", category: "Tafseer", language: "Arabic", duration: 3300, tags: ["tafseer"], status: "draft", featured: false, publishDate: null, audioFile: null, thumbnail: null, channels: ["app"] },
];

export const news = [
  { id: "nw_1", title: "Placeholder News: Weekly Programme Update", shortDescription: "Short placeholder summary for the news article.", body: "<p>Placeholder article body. Replace with real editorial content once the backend is connected.</p>", category: "Announcement", author: "Placeholder Author", tags: ["update"], status: "published", featured: true, publishDate: iso(-1), channels: ["website", "app"], image: null },
  { id: "nw_2", title: "Placeholder News: Community Gathering Recap", shortDescription: "Short placeholder summary for the news article.", body: "<p>Placeholder article body.</p>", category: "Community", author: "Placeholder Author", tags: ["community"], status: "scheduled", featured: false, publishDate: iso(4), channels: ["website"], image: null },
  { id: "nw_3", title: "Placeholder News: Draft Article", shortDescription: "Short placeholder summary.", body: "<p>Placeholder draft body.</p>", category: "General", author: "Placeholder Author", tags: [], status: "draft", featured: false, publishDate: null, channels: ["website", "app"], image: null },
];

export const events = [
  { id: "ev_1", title: "Placeholder Event: Monthly Ijtema", description: "Placeholder event description.", date: iso(6), startTime: "18:00", endTime: "21:00", location: "Placeholder Venue", address: "Placeholder Address Line", city: "Placeholder City", organizer: "Placeholder Organizer", category: "Programme", registrationLink: "", featured: true, status: "published", channels: ["website", "app"], image: null },
  { id: "ev_2", title: "Placeholder Event: Youth Session", description: "Placeholder event description.", date: iso(20), startTime: "10:00", endTime: "13:00", location: "Placeholder Hall", address: "Placeholder Address Line", city: "Placeholder City", organizer: "Placeholder Organizer", category: "Youth", registrationLink: "", featured: false, status: "draft", channels: ["website"], image: null },
  { id: "ev_3", title: "Placeholder Event: Past Seminar", description: "Placeholder event description.", date: iso(-14), startTime: "16:00", endTime: "19:00", location: "Placeholder Centre", address: "Placeholder Address Line", city: "Placeholder City", organizer: "Placeholder Organizer", category: "Seminar", registrationLink: "", featured: false, status: "published", channels: ["website", "app"], image: null },
];

export const media = [
  { id: "md_1", title: "Placeholder Photo 01", type: "photo", description: "Placeholder media item.", category: "Programmes", tags: ["placeholder"], status: "published", date: iso(-3), size: 824000, url: null },
  { id: "md_2", title: "Placeholder Photo 02", type: "photo", description: "Placeholder media item.", category: "Centres", tags: ["placeholder"], status: "published", date: iso(-5), size: 1240000, url: null },
  { id: "md_3", title: "Placeholder Video 01", type: "video", description: "Placeholder media item.", category: "Lectures", tags: ["placeholder"], status: "draft", date: iso(-7), size: 48240000, url: null },
  { id: "md_4", title: "Placeholder Audio 01", type: "audio", description: "Placeholder media item.", category: "Naat", tags: ["placeholder"], status: "published", date: iso(-9), size: 6240000, url: null },
  { id: "md_5", title: "Placeholder Photo 03", type: "photo", description: "Placeholder media item.", category: "Events", tags: [], status: "published", date: iso(-11), size: 990000, url: null },
  { id: "md_6", title: "Placeholder Video 02", type: "video", description: "Placeholder media item.", category: "Events", tags: [], status: "archived", date: iso(-13), size: 72400000, url: null },
];

export const announcements = [
  { id: "an_1", title: "Placeholder Announcement", message: "Placeholder announcement message shown on the website and inside the app.", type: "General", priority: "Normal", startDate: iso(-1), endDate: iso(10), status: "published", channels: ["website", "app"] },
  { id: "an_2", title: "Placeholder App Update Notice", message: "Placeholder message about a new application release.", type: "App Update", priority: "High", startDate: iso(0), endDate: iso(14), status: "draft", channels: ["app"] },
];

export const leadership = [
  { id: "ld_1", name: "Placeholder Member One", designation: "Placeholder Designation", bio: "Placeholder biography — replace with verified information.", order: 1, status: "active", photo: null },
  { id: "ld_2", name: "Placeholder Member Two", designation: "Placeholder Designation", bio: "Placeholder biography — replace with verified information.", order: 2, status: "active", photo: null },
  { id: "ld_3", name: "Placeholder Member Three", designation: "Placeholder Designation", bio: "Placeholder biography — replace with verified information.", order: 3, status: "disabled", photo: null },
];

export const centers = [
  { id: "ct_1", name: "Placeholder Centre — North", city: "Placeholder City", state: "Placeholder State", address: "Placeholder Address Line", phone: "+00 000 000 0000", email: "placeholder@example.com", mapUrl: "", description: "Placeholder centre description.", status: "active", image: null },
  { id: "ct_2", name: "Placeholder Centre — South", city: "Placeholder City", state: "Placeholder State", address: "Placeholder Address Line", phone: "+00 000 000 0000", email: "placeholder@example.com", mapUrl: "", description: "Placeholder centre description.", status: "active", image: null },
  { id: "ct_3", name: "Placeholder Centre — East", city: "Placeholder City", state: "Placeholder State", address: "Placeholder Address Line", phone: "+00 000 000 0000", email: "placeholder@example.com", mapUrl: "", description: "Placeholder centre description.", status: "disabled", image: null },
];

export const adminUsers = [
  { id: "u_1", name: "Placeholder Super Admin", email: "superadmin@example.com", role: "Super Admin", status: "active", lastLogin: iso(0, 9), createdAt: iso(-200) },
  { id: "u_2", name: "Placeholder Content Manager", email: "content@example.com", role: "Content Manager", status: "active", lastLogin: iso(-1, 18), createdAt: iso(-150) },
  { id: "u_3", name: "Placeholder Editor", email: "editor@example.com", role: "Editor", status: "active", lastLogin: iso(-3, 12), createdAt: iso(-90) },
  { id: "u_4", name: "Placeholder Media Manager", email: "media@example.com", role: "Media Manager", status: "disabled", lastLogin: iso(-30, 11), createdAt: iso(-60) },
  { id: "u_5", name: "Placeholder Event Manager", email: "events@example.com", role: "Event Manager", status: "active", lastLogin: iso(-2, 15), createdAt: iso(-45) },
];

export const roles = [
  { id: "r_1", name: "Super Admin", description: "Full access to every module and setting.", users: 1, system: true, permissions: { "*": ["view", "create", "edit", "delete", "publish"] } },
  { id: "r_2", name: "Content Manager", description: "Manages Islamic content, news, lectures and events.", users: 1, system: false, permissions: { Content: ["view", "create", "edit", "publish"], News: ["view", "create", "edit", "publish"], Lectures: ["view", "create", "edit"], Events: ["view", "create", "edit"] } },
  { id: "r_3", name: "Editor", description: "Can draft and edit content but not publish.", users: 1, system: false, permissions: { Content: ["view", "create", "edit"], News: ["view", "create", "edit"] } },
  { id: "r_4", name: "Media Manager", description: "Manages the media gallery and uploads.", users: 1, system: false, permissions: { Media: ["view", "create", "edit", "delete"] } },
  { id: "r_5", name: "Event Manager", description: "Manages events and programmes.", users: 1, system: false, permissions: { Events: ["view", "create", "edit", "publish"] } },
];

export const activityLogs = [
  { id: "log_1", admin: "Placeholder Content Manager", action: "publish", module: "Lectures", description: "Admin published a new lecture.", timestamp: iso(0, 9), ip: "0.0.0.0 (placeholder)", status: "success" },
  { id: "log_2", admin: "Placeholder Editor", action: "update", module: "Events", description: "Event details were updated.", timestamp: iso(0, 8), ip: "0.0.0.0 (placeholder)", status: "success" },
  { id: "log_3", admin: "Placeholder Super Admin", action: "update", module: "Quran", description: "Quran surah metadata updated.", timestamp: iso(-1, 20), ip: "0.0.0.0 (placeholder)", status: "success" },
  { id: "log_4", admin: "Placeholder Content Manager", action: "create", module: "News", description: "News article published.", timestamp: iso(-1, 16), ip: "0.0.0.0 (placeholder)", status: "success" },
  { id: "log_5", admin: "Placeholder Media Manager", action: "upload", module: "Media", description: "Media item uploaded to the gallery.", timestamp: iso(-2, 14), ip: "0.0.0.0 (placeholder)", status: "success" },
  { id: "log_6", admin: "Placeholder Super Admin", action: "login", module: "Users", description: "Admin logged in.", timestamp: iso(-2, 9), ip: "0.0.0.0 (placeholder)", status: "success" },
  { id: "log_7", admin: "Placeholder Editor", action: "delete", module: "Content", description: "Draft article deleted.", timestamp: iso(-3, 11), ip: "0.0.0.0 (placeholder)", status: "failed" },
];

export const appNotifications = [
  { id: "ntf_1", title: "Placeholder Notification", message: "Placeholder push notification message.", audience: "All users", schedule: iso(-1, 19), status: "sent", image: null },
  { id: "ntf_2", title: "Placeholder Scheduled Notification", message: "Placeholder scheduled push notification message.", audience: "App users", schedule: iso(3, 10), status: "scheduled", image: null },
  { id: "ntf_3", title: "Placeholder Draft Notification", message: "Placeholder draft.", audience: "All users", schedule: null, status: "draft", image: null },
];

export const appSettings = {
  appName: "Sunni Dawate Islami (placeholder)",
  appVersion: "1.0.0",
  minSupportedVersion: "1.0.0",
  forceUpdate: false,
  maintenanceMode: false,
  playStoreUrl: "",
  appStoreUrl: "",
  downloads: { total: 0, note: "Analytics placeholder — requires backend/store analytics integration." },
};

export const appContent = {
  banners: [
    { id: "bn_1", title: "Placeholder Banner 1", link: "", order: 1, status: "active" },
    { id: "bn_2", title: "Placeholder Banner 2", link: "", order: 2, status: "inactive" },
  ],
  featuredQuran: [1, 2],
  featuredLectures: ["lec_1"],
  featuredEvents: ["ev_1"],
  featuredContent: ["ic_1", "ic_2"],
};

export const homepage = {
  heroTitle: "Placeholder hero title",
  heroSubtitle: "Placeholder hero subtitle — replace with approved copy.",
  heroImage: null,
  primaryCtaLabel: "Placeholder CTA",
  primaryCtaUrl: "",
  secondaryCtaLabel: "Placeholder CTA",
  secondaryCtaUrl: "",
  featuredContent: ["ic_1"],
  featuredEvents: ["ev_1"],
  featuredLectures: ["lec_1"],
  appPromoTitle: "Placeholder app promotion title",
  appPromoText: "Placeholder app promotion description.",
  communityTitle: "Placeholder community section title",
  communityText: "Placeholder community section description.",
};

export const navigation = [
  { id: "nav_1", label: "Home", url: "/", order: 1, visible: true },
  { id: "nav_2", label: "About", url: "/about", order: 2, visible: true },
  { id: "nav_3", label: "Quran", url: "/quran", order: 3, visible: true },
  { id: "nav_4", label: "Lectures", url: "/lectures", order: 4, visible: true },
  { id: "nav_5", label: "Events", url: "/events", order: 5, visible: true },
  { id: "nav_6", label: "Contact", url: "/contact", order: 6, visible: false },
];

export const footer = {
  description: "Placeholder footer description text.",
  email: "placeholder@example.com",
  phone: "+00 000 000 0000",
  address: "Placeholder Address Line",
  copyright: "© Placeholder — all rights reserved.",
  social: { facebook: "", instagram: "", youtube: "", x: "", whatsapp: "", telegram: "" },
  links: [
    { id: "fl_1", label: "Privacy Policy", url: "/privacy" },
    { id: "fl_2", label: "Terms of Use", url: "/terms" },
  ],
};

export const seo = {
  siteTitle: "Placeholder site title",
  metaDescription: "Placeholder meta description for search engines.",
  keywords: ["placeholder"],
  ogImage: null,
  robots: "index, follow",
  canonical: "",
};

export const organizationPages = {
  about: { title: "About Us", body: "<p>Placeholder about content — replace with approved organizational text.</p>", status: "draft", updatedAt: iso(-10) },
  mission: { title: "Mission", body: "<p>Placeholder mission statement — replace with approved text.</p>", status: "draft", updatedAt: iso(-10) },
  vision: { title: "Vision", body: "<p>Placeholder vision statement — replace with approved text.</p>", status: "draft", updatedAt: iso(-10) },
  values: { title: "Values", body: "<p>Placeholder values — replace with approved text.</p>", status: "draft", updatedAt: iso(-10) },
  history: { title: "History / Journey", body: "<p>Placeholder history — do not publish unverified information.</p>", status: "draft", updatedAt: iso(-10) },
  contact: { email: "placeholder@example.com", phone: "+00 000 000 0000", address: "Placeholder Address Line", mapUrl: "", status: "draft" },
};

export const settings = {
  general: { organizationName: "Sunni Dawate Islami (placeholder)", logo: null, favicon: null, contactEmail: "placeholder@example.com", phone: "+00 000 000 0000", address: "Placeholder Address Line" },
  security: { passwordMinLength: 10, requireSymbols: true, sessionTimeout: 30, twoFactor: false },
  website: { maintenanceMode: false, commentsEnabled: false, defaultLanguage: "English" },
  social: { facebook: "", instagram: "", youtube: "", x: "", whatsapp: "", telegram: "" },
  notifications: { emailOnPublish: true, emailOnNewAdmin: true, pushEnabled: false },
};

/* ---------------------------- dashboard stats ---------------------------- */
export const dashboardStats = {
  surahs: surahs.length,
  content: islamicContent.length,
  lectures: lectures.length,
  events: events.length,
  news: news.length,
  media: media.length,
  centers: centers.length,
  downloads: 0,
  admins: adminUsers.filter((u) => u.status === "active").length,
};

export const contentOverTime = [
  { label: "Jan", value: 4 },
  { label: "Feb", value: 7 },
  { label: "Mar", value: 5 },
  { label: "Apr", value: 9 },
  { label: "May", value: 12 },
  { label: "Jun", value: 8 },
  { label: "Jul", value: 14 },
  { label: "Aug", value: 11 },
];

export const downloadsSeries = [
  { label: "Jan", value: 0 },
  { label: "Feb", value: 0 },
  { label: "Mar", value: 0 },
  { label: "Apr", value: 0 },
  { label: "May", value: 0 },
  { label: "Jun", value: 0 },
  { label: "Jul", value: 0 },
  { label: "Aug", value: 0 },
];

export const contentDistribution = [
  { label: "Islamic Content", value: islamicContent.length, color: "#05603a" },
  { label: "Lectures", value: lectures.length, color: "#0f9b64" },
  { label: "News", value: news.length, color: "#b48a42" },
  { label: "Events", value: events.length, color: "#d9b877" },
  { label: "Media", value: media.length, color: "#8aa79a" },
];
