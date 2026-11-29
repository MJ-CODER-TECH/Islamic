export const STATUS = {
  DRAFT: "draft",
  PUBLISHED: "published",
  ARCHIVED: "archived",
  SCHEDULED: "scheduled",
  ACTIVE: "active",
  DISABLED: "disabled",
  SENT: "sent",
  CANCELLED: "cancelled",
};

export const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export const CONTENT_CATEGORIES = [
  "Aqeedah",
  "Fiqh",
  "Hadith",
  "Seerah",
  "Duas & Azkar",
  "Tafseer",
  "General",
];

export const LANGUAGES = ["Arabic", "Urdu", "English", "Hindi", "Gujarati"];

export const PLATFORMS = [
  { value: "website", label: "Website" },
  { value: "app", label: "Mobile App" },
];

/** Distribution channels — one content record, many consumers. */
export const DEFAULT_CHANNELS = ["website", "app"];

export const PERMISSION_MODULES = [
  "Quran",
  "Content",
  "Lectures",
  "News",
  "Events",
  "Media",
  "Website",
  "App",
  "Users",
  "Settings",
];

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete", "publish"];

export const PLACEHOLDER_NOTICE =
  "Placeholder data — replace with real records once the backend REST API is connected.";
