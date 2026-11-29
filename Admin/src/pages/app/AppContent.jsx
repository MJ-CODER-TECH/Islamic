import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  GripVertical,
  Image as ImageIcon,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import FileUpload from "../../components/upload/FileUpload";
import { appSettingsService } from "../../services/appService";
import { get, upload } from "../../services/api";

/*
|--------------------------------------------------------------------------
| Home Section Types
|--------------------------------------------------------------------------
*/

const HOME_SECTION_TYPES = [
  "featured_content",
  "featured_lectures",
  "featured_events",
  "latest_news",
  "announcements",
  "banners",
  "quran",
  "centers",
  "custom",
];

const HOME_SECTION_LABELS = {
  featured_content: "Featured Content",
  featured_lectures: "Featured Lectures",
  featured_events: "Featured Events",
  latest_news: "Latest News",
  announcements: "Announcements",
  banners: "Banners",
  quran: "Quran",
  centers: "Centers",
  custom: "Custom",
};

/*
|--------------------------------------------------------------------------
| Empty Objects
|--------------------------------------------------------------------------
*/

const emptyBanner = {
  title: "",
  imageUrl: "",
  linkUrl: "",
  order: 0,
  isActive: true,
  startAt: "",
  endAt: "",
};

const emptySection = {
  key: "",
  title: "",
  type: "featured_content",
  enabled: true,
  order: 0,
  itemLimit: 5,
};

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/**
 * Safely get MongoDB / frontend ID.
 */
function getId(item) {
  if (typeof item === "string") {
    return item;
  }

  if (item?._id) {
    return String(item._id);
  }

  if (item?.id) {
    return String(item.id);
  }

  return null;
}

/**
 * API response:
 *
 * { success, message, data: {...} }
 *
 * resourceService / API wrappers may return different shapes,
 * so keep this helper defensive.
 */
function extractSettings(response) {
  return response?.data ?? response ?? {};
}

/**
 * Extract array from common API pagination shapes.
 */
function extractList(response) {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.items)) {
    return data.items;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.docs)) {
    return data.docs;
  }

  return [];
}

/**
 * Convert stored ISO date into datetime-local value.
 */
function toDateTimeLocal(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset = date.getTimezoneOffset();

  const localDate = new Date(date.getTime() - offset * 60000);

  return localDate.toISOString().slice(0, 16);
}

/**
 * Convert datetime-local to ISO string.
 */
function toISOStringOrUndefined(value) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return date.toISOString();
}

/**
 * Normalize home section.
 */
function normalizeSection(section, index) {
  return {
    key: section?.key || `section_${index + 1}`,

    title: section?.title || "",

    type: HOME_SECTION_TYPES.includes(section?.type)
      ? section.type
      : "featured_content",

    enabled: section?.enabled !== false,

    order: typeof section?.order === "number" ? section.order : index,

    itemLimit: typeof section?.itemLimit === "number" ? section.itemLimit : 5,
  };
}

/**
 * Normalize banner.
 */
function normalizeBanner(banner, index) {
  return {
    title: banner?.title || "",

    imageUrl: banner?.imageUrl || "",

    linkUrl: banner?.linkUrl || "",

    order: typeof banner?.order === "number" ? banner.order : index,

    isActive: banner?.isActive !== false,

    startAt: toDateTimeLocal(banner?.startAt),

    endAt: toDateTimeLocal(banner?.endAt),
  };
}

/**
 * Normalize ObjectId arrays.
 */
function normalizeObjectIds(items = []) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => getId(item))
    .filter(Boolean)
    .map(String);
}

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

export default function AppContent() {
  /*
  |--------------------------------------------------------------------------
  | App Settings
  |--------------------------------------------------------------------------
  */

  const [settings, setSettings] = useState({
    homeSections: [],
    featuredContent: [],
    featuredLectures: [],
    featuredEvents: [],
    banners: [],
  });

  /*
  |--------------------------------------------------------------------------
  | Real API Options
  |--------------------------------------------------------------------------
  */

  const [contentOptions, setContentOptions] = useState([]);
  const [lectureOptions, setLectureOptions] = useState([]);
  const [eventOptions, setEventOptions] = useState([]);

  /*
  |--------------------------------------------------------------------------
  | Loading / Saving
  |--------------------------------------------------------------------------
  */

  const [loading, setLoading] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | Messages
  |--------------------------------------------------------------------------
  */

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /*
  |--------------------------------------------------------------------------
  | UI
  |--------------------------------------------------------------------------
  */

  const [expandedSection, setExpandedSection] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Initial Load
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadSettings();
    loadFeaturedOptions();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Load App Settings
  |--------------------------------------------------------------------------
  */

  async function loadSettings() {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await appSettingsService.read();

      const data = extractSettings(response);

      setSettings({
        homeSections: Array.isArray(data.homeSections)
          ? data.homeSections.map(normalizeSection)
          : [],

        featuredContent: Array.isArray(data.featuredContent)
          ? normalizeObjectIds(data.featuredContent)
          : [],

        featuredLectures: Array.isArray(data.featuredLectures)
          ? normalizeObjectIds(data.featuredLectures)
          : [],

        featuredEvents: Array.isArray(data.featuredEvents)
          ? normalizeObjectIds(data.featuredEvents)
          : [],

        banners: Array.isArray(data.banners)
          ? data.banners.map(normalizeBanner)
          : [],
      });
    } catch (err) {
      console.error("Failed to load app content:", err);

      setError(err?.message || "Failed to load mobile app content.");
    } finally {
      setLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Load Real Content / Lectures / Events
  |--------------------------------------------------------------------------
  */

  async function loadFeaturedOptions() {
    setLoadingOptions(true);

    try {
      const [contentResponse, lectureResponse, eventResponse] =
        await Promise.all([
          get("/admin/content"),
          get("/admin/lectures"),
          get("/admin/events"),
        ]);

      const content = extractList(contentResponse);
      const lectures = extractList(lectureResponse);
      const events = extractList(eventResponse);

      /*
       * Only published records are useful for the
       * public mobile application.
       *
       * If an endpoint already returns only published
       * records, this still works correctly.
       */

      setContentOptions(
        content.filter((item) => !item?.status || item.status === "published"),
      );

      setLectureOptions(
        lectures.filter((item) => !item?.status || item.status === "published"),
      );

      setEventOptions(
        events.filter((item) => !item?.status || item.status === "published"),
      );
    } catch (err) {
      console.error("Failed to load featured options:", err);

      setError(err?.message || "Failed to load content, lectures and events.");
    } finally {
      setLoadingOptions(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Generic Setting Update
  |--------------------------------------------------------------------------
  */

  function updateSetting(field, value) {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  /*
  |--------------------------------------------------------------------------
  | Home Sections
  |--------------------------------------------------------------------------
  */

  function addSection() {
    const nextOrder = settings.homeSections.length;

    const section = {
      ...emptySection,

      key: `section_${Date.now()}`,

      order: nextOrder,
    };

    setSettings((prev) => ({
      ...prev,

      homeSections: [...prev.homeSections, section],
    }));

    setExpandedSection(settings.homeSections.length);
  }

  function updateSection(index, field, value) {
    setSettings((prev) => {
      const sections = [...prev.homeSections];

      sections[index] = {
        ...sections[index],
        [field]: value,
      };

      return {
        ...prev,
        homeSections: sections,
      };
    });
  }

  function removeSection(index) {
    setSettings((prev) => {
      const sections = prev.homeSections
        .filter((_, i) => i !== index)
        .map((section, i) => ({
          ...section,
          order: i,
        }));

      return {
        ...prev,
        homeSections: sections,
      };
    });

    setExpandedSection(null);
  }

  function moveSection(index, direction) {
    setSettings((prev) => {
      const sections = [...prev.homeSections];

      const targetIndex = direction === "up" ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= sections.length) {
        return prev;
      }

      [sections[index], sections[targetIndex]] = [
        sections[targetIndex],
        sections[index],
      ];

      return {
        ...prev,

        homeSections: sections.map((section, i) => ({
          ...section,
          order: i,
        })),
      };
    });
  }

  /*
  |--------------------------------------------------------------------------
  | Featured Selection
  |--------------------------------------------------------------------------
  */

  function toggleFeatured(field, id) {
    if (!id) {
      return;
    }

    const normalizedId = String(id);

    setSettings((prev) => {
      const current = normalizeObjectIds(prev[field]);

      const exists = current.includes(normalizedId);

      return {
        ...prev,

        [field]: exists
          ? current.filter((itemId) => itemId !== normalizedId)
          : [...current, normalizedId],
      };
    });
  }

  /*
  |--------------------------------------------------------------------------
  | Banners
  |--------------------------------------------------------------------------
  */

  function addBanner() {
    setSettings((prev) => ({
      ...prev,

      banners: [
        ...prev.banners,

        {
          ...emptyBanner,

          order: prev.banners.length,
        },
      ],
    }));
  }

  function updateBanner(index, field, value) {
    setSettings((prev) => {
      const banners = [...prev.banners];

      banners[index] = {
        ...banners[index],
        [field]: value,
      };

      return {
        ...prev,
        banners,
      };
    });
  }

  function removeBanner(index) {
    setSettings((prev) => ({
      ...prev,

      banners: prev.banners
        .filter((_, i) => i !== index)
        .map((banner, i) => ({
          ...banner,
          order: i,
        })),
    }));
  }

  /*
  |--------------------------------------------------------------------------
  | Banner Image Upload
  |--------------------------------------------------------------------------
  */

  async function handleBannerImage(file, index) {
    if (!file) {
      return;
    }

    setUploadingBanner(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("file", file);

      const response = await upload("/admin/uploads/image", formData);

      const data = response?.data ?? response;

      const imageUrl =
        data?.url || data?.secureUrl || data?.fileUrl || data?.path;

      if (!imageUrl) {
        throw new Error("Upload succeeded but no image URL was returned.");
      }

      updateBanner(index, "imageUrl", imageUrl);

      setSuccess("Banner image uploaded.");
    } catch (err) {
      console.error("Banner image upload failed:", err);

      setError(err?.message || "Failed to upload banner image.");
    } finally {
      setUploadingBanner(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Save
  |--------------------------------------------------------------------------
  */

  async function save() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      /*
       * Only send fields supported by
       * backend AppSettings schema.
       */

      const payload = {
        homeSections: settings.homeSections.map((section, index) => ({
          key: String(section.key || "").trim(),

          title: section.title?.trim() || undefined,

          type: section.type,

          enabled: Boolean(section.enabled),

          order: index,

          itemLimit: Number(section.itemLimit || 5),
        })),

        featuredContent: normalizeObjectIds(settings.featuredContent),

        featuredLectures: normalizeObjectIds(settings.featuredLectures),

        featuredEvents: normalizeObjectIds(settings.featuredEvents),

        banners: settings.banners.map((banner, index) => {
          const item = {
            title: banner.title?.trim() || undefined,

            imageUrl: banner.imageUrl?.trim(),

            linkUrl: banner.linkUrl?.trim() || undefined,

            order: index,

            isActive: Boolean(banner.isActive),
          };

          const startAt = toISOStringOrUndefined(banner.startAt);

          const endAt = toISOStringOrUndefined(banner.endAt);

          if (startAt) {
            item.startAt = startAt;
          }

          if (endAt) {
            item.endAt = endAt;
          }

          return item;
        }),
      };

      /*
       * Basic frontend validation.
       */

      const invalidSection = payload.homeSections.find(
        (section) => !section.key || !HOME_SECTION_TYPES.includes(section.type),
      );

      if (invalidSection) {
        throw new Error(
          "Every home section must have a valid key and section type.",
        );
      }

      const invalidBanner = payload.banners.find((banner) => !banner.imageUrl);

      if (invalidBanner) {
        throw new Error("Every app banner must have an image.");
      }

      /*
       * Save to:
       *
       * PUT /app/settings
       */

      const response = await appSettingsService.save(payload);

      const saved = extractSettings(response);

      /*
       * Keep UI synchronized with backend response.
       */

      setSettings({
        homeSections: Array.isArray(saved.homeSections)
          ? saved.homeSections.map(normalizeSection)
          : payload.homeSections,

        featuredContent: Array.isArray(saved.featuredContent)
          ? normalizeObjectIds(saved.featuredContent)
          : payload.featuredContent,

        featuredLectures: Array.isArray(saved.featuredLectures)
          ? normalizeObjectIds(saved.featuredLectures)
          : payload.featuredLectures,

        featuredEvents: Array.isArray(saved.featuredEvents)
          ? normalizeObjectIds(saved.featuredEvents)
          : payload.featuredEvents,

        banners: Array.isArray(saved.banners)
          ? saved.banners.map(normalizeBanner)
          : payload.banners.map(normalizeBanner),
      });

      setSuccess("Mobile app content saved successfully.");
    } catch (err) {
      console.error("Failed to save app content:", err);

      setError(err?.message || "Failed to save mobile app content.");
    } finally {
      setSaving(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Loading Screen
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-sm text-slate-500">Loading app content...</div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <div className="space-y-6">
      {/* ======================================================
          Header
      ====================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">App Content</h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage the content and sections displayed on the Sunni Dawate Islami
            mobile app.
          </p>
        </div>

        <button
          type="button"
          onClick={save}
          disabled={saving || uploadingBanner}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={17} />

          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* ======================================================
          Messages
      ====================================================== */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* ======================================================
          Home Sections
      ====================================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Home Sections
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Control the order and visibility of sections on the mobile app
              home screen.
            </p>
          </div>

          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <Plus size={17} />
            Add Section
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {settings.homeSections.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              No home sections configured.
            </div>
          ) : (
            settings.homeSections.map((section, index) => {
              const expanded = expandedSection === index;

              return (
                <div key={`${section.key}-${index}`} className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="hidden text-slate-400 sm:block">
                      <GripVertical size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-medium text-slate-900">
                          {section.title || HOME_SECTION_LABELS[section.type]}
                        </h3>

                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                          {HOME_SECTION_LABELS[section.type]}
                        </span>

                        {!section.enabled && (
                          <span className="rounded-full bg-red-50 px-2 py-1 text-xs text-red-600">
                            Disabled
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-slate-400">
                        Key: {section.key}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => moveSection(index, "up")}
                      disabled={index === 0}
                      className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30 sm:block"
                      title="Move up"
                    >
                      <ChevronUp size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => moveSection(index, "down")}
                      disabled={index === settings.homeSections.length - 1}
                      className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30 sm:block"
                      title="Move down"
                    >
                      <ChevronDown size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSection(expanded ? null : index)
                      }
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                      {expanded ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeSection(index)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Delete section"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Section Key
                        </label>

                        <input
                          value={section.key}
                          onChange={(e) =>
                            updateSection(index, "key", e.target.value)
                          }
                          maxLength={50}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                          placeholder="featured_lectures"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Display Title
                        </label>

                        <input
                          value={section.title}
                          onChange={(e) =>
                            updateSection(index, "title", e.target.value)
                          }
                          maxLength={100}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                          placeholder="Featured Lectures"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Section Type
                        </label>

                        <select
                          value={section.type}
                          onChange={(e) =>
                            updateSection(index, "type", e.target.value)
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        >
                          {HOME_SECTION_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {HOME_SECTION_LABELS[type]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Item Limit
                        </label>

                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={section.itemLimit}
                          onChange={(e) =>
                            updateSection(
                              index,
                              "itemLimit",
                              Number(e.target.value),
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>

                      <label className="flex cursor-pointer items-center gap-3 md:col-span-2">
                        <input
                          type="checkbox"
                          checked={section.enabled}
                          onChange={(e) =>
                            updateSection(index, "enabled", e.target.checked)
                          }
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                        />

                        <span className="text-sm font-medium text-slate-700">
                          Show this section in the mobile app
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ======================================================
          Featured Content
      ====================================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Featured Content
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select published Islamic content to feature on the mobile app.
          </p>
        </div>

        <div className="grid gap-3 p-5 md:grid-cols-2 lg:grid-cols-3">
          {loadingOptions ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 md:col-span-2 lg:col-span-3">
              Loading Islamic content...
            </div>
          ) : (
            <>
              {contentOptions.map((item) => {
                const id = getId(item);

                if (!id) {
                  return null;
                }

                const selected = normalizeObjectIds(
                  settings.featuredContent,
                ).includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleFeatured("featuredContent", id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-900">
                          {item.title || item.name || "Untitled Content"}
                        </div>

                        {item.category && (
                          <div className="mt-1 text-xs text-slate-500">
                            {item.category}
                          </div>
                        )}
                      </div>

                      <div
                        className={`h-5 w-5 rounded-full border ${
                          selected
                            ? "border-emerald-600 bg-emerald-600"
                            : "border-slate-300"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {contentOptions.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 md:col-span-2 lg:col-span-3">
                  <div>No published Islamic content available.</div>

                  <div className="mt-1 text-xs text-slate-400">
                    Create and publish content from Content Management first.
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ======================================================
          Featured Lectures
      ====================================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Featured Lectures
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select published lectures to display in the app's featured section.
          </p>
        </div>

        <div className="grid gap-3 p-5 md:grid-cols-2 lg:grid-cols-3">
          {loadingOptions ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 md:col-span-2 lg:col-span-3">
              Loading lectures...
            </div>
          ) : (
            <>
              {lectureOptions.map((item) => {
                const id = getId(item);

                if (!id) {
                  return null;
                }

                const selected = normalizeObjectIds(
                  settings.featuredLectures,
                ).includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleFeatured("featuredLectures", id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-900">
                          {item.title || "Untitled Lecture"}
                        </div>

                        {item.speaker && (
                          <div className="mt-1 text-xs text-slate-500">
                            {item.speaker}
                          </div>
                        )}
                      </div>

                      <div
                        className={`h-5 w-5 rounded-full border ${
                          selected
                            ? "border-emerald-600 bg-emerald-600"
                            : "border-slate-300"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {lectureOptions.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 md:col-span-2 lg:col-span-3">
                  <div>No published lectures available.</div>

                  <div className="mt-1 text-xs text-slate-400">
                    Create and publish lectures from Lecture Management first.
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ======================================================
          Featured Events
      ====================================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Featured Events
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select published events to feature in the mobile application.
          </p>
        </div>

        <div className="grid gap-3 p-5 md:grid-cols-2 lg:grid-cols-3">
          {loadingOptions ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 md:col-span-2 lg:col-span-3">
              Loading events...
            </div>
          ) : (
            <>
              {eventOptions.map((item) => {
                const id = getId(item);

                if (!id) {
                  return null;
                }

                const selected = normalizeObjectIds(
                  settings.featuredEvents,
                ).includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleFeatured("featuredEvents", id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-900">
                          {item.title || "Untitled Event"}
                        </div>

                        {item.location && (
                          <div className="mt-1 text-xs text-slate-500">
                            {item.location}
                          </div>
                        )}

                        {item.address && (
                          <div className="mt-1 text-xs text-slate-400">
                            {item.address}
                          </div>
                        )}
                      </div>

                      <div
                        className={`h-5 w-5 rounded-full border ${
                          selected
                            ? "border-emerald-600 bg-emerald-600"
                            : "border-slate-300"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {eventOptions.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 md:col-span-2 lg:col-span-3">
                  <div>No published events available.</div>

                  <div className="mt-1 text-xs text-slate-400">
                    Create and publish events from Event Management first.
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ======================================================
          App Banners
      ====================================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              App Banners
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage promotional banners shown inside the mobile application.
            </p>
          </div>

          <button
            type="button"
            onClick={addBanner}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <Plus size={17} />
            Add Banner
          </button>
        </div>

        <div className="space-y-5 p-5">
          {settings.banners.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center">
              <ImageIcon className="mx-auto text-slate-400" size={30} />

              <p className="mt-3 text-sm text-slate-500">
                No banners configured.
              </p>
            </div>
          ) : (
            settings.banners.map((banner, index) => (
              <div
                key={`banner-${index}`}
                className="rounded-2xl border border-slate-200 p-5"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600">
                      {index + 1}
                    </div>

                    <div>
                      <div className="font-medium text-slate-900">
                        {banner.title || `Banner ${index + 1}`}
                      </div>

                      <div className="text-xs text-slate-400">
                        Order: {index}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateBanner(index, "isActive", !banner.isActive)
                      }
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                      title={
                        banner.isActive ? "Disable banner" : "Enable banner"
                      }
                    >
                      {banner.isActive ? (
                        <Eye size={17} />
                      ) : (
                        <EyeOff size={17} />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeBanner(index)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Delete banner"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
                  {/* Banner Image */}

                  <div>
                    <div className="mb-2 text-sm font-medium text-slate-700">
                      Banner Image
                    </div>

                    {banner.imageUrl ? (
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        <img
                          src={banner.imageUrl}
                          alt={banner.title || "Banner"}
                          className="aspect-video w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
                        <div className="text-center">
                          <ImageIcon
                            className="mx-auto text-slate-400"
                            size={28}
                          />

                          <p className="mt-2 text-xs text-slate-500">
                            No image selected
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="mt-3">
                      <FileUpload
                        accept="image/*"
                        multiple={false}
                        onChange={(file) =>
                          handleBannerImage(
                            Array.isArray(file) ? file[0] : file,
                            index,
                          )
                        }
                      />
                    </div>

                    {uploadingBanner && (
                      <p className="mt-2 text-xs text-emerald-600">
                        Uploading image...
                      </p>
                    )}
                  </div>

                  {/* Banner Fields */}

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Title
                      </label>

                      <input
                        value={banner.title}
                        onChange={(e) =>
                          updateBanner(index, "title", e.target.value)
                        }
                        maxLength={120}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        placeholder="Banner title"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Image URL
                      </label>

                      <input
                        value={banner.imageUrl}
                        onChange={(e) =>
                          updateBanner(index, "imageUrl", e.target.value)
                        }
                        maxLength={2048}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        placeholder="https://..."
                      />

                      <p className="mt-1 text-xs text-slate-400">
                        Required by the backend.
                      </p>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Link URL
                      </label>

                      <input
                        value={banner.linkUrl}
                        onChange={(e) =>
                          updateBanner(index, "linkUrl", e.target.value)
                        }
                        maxLength={2048}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                        placeholder="https://..."
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Start At
                      </label>

                      <input
                        type="datetime-local"
                        value={banner.startAt}
                        onChange={(e) =>
                          updateBanner(index, "startAt", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        End At
                      </label>

                      <input
                        type="datetime-local"
                        value={banner.endAt}
                        onChange={(e) =>
                          updateBanner(index, "endAt", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-3 md:col-span-2">
                      <input
                        type="checkbox"
                        checked={banner.isActive}
                        onChange={(e) =>
                          updateBanner(index, "isActive", e.target.checked)
                        }
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                      />

                      <span className="text-sm font-medium text-slate-700">
                        Banner is active
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ======================================================
          Bottom Save
      ====================================================== */}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={saving || uploadingBanner}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={17} />

          {saving ? "Saving..." : "Save App Content"}
        </button>
      </div>
    </div>
  );
}
