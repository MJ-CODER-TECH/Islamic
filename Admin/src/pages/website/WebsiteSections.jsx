import React, { useEffect, useState } from "react";
import { ArrowRight, Layers, Loader2, Save } from "lucide-react";
import { Link } from "react-router-dom";

import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import { Toggle } from "../../components/forms/FormControls";
import Button from "../../components/common/Button";

import { homepageService } from "../../services/websiteService";
import { useToast } from "../../context/ToastContext";

/*
 * Backend homepage schema supports these visibility controls:
 *
 * showLatestNews
 * showUpcomingEvents
 * showFeaturedLectures
 * showFeaturedContent
 *
 * Other modules such as Quran, Content, News, Events, Media and
 * Centers have their own source-management pages. They should
 * not be sent as fake visibility fields to the homepage API.
 */

const DEFAULT_HOME = {
  heroTitle: "",
  heroSubtitle: "",
  heroImage: "",
  heroCtaLabel: "",
  heroCtaUrl: "",

  introHeading: "",
  introText: "",

  highlights: [],
  sections: [],

  showLatestNews: true,
  showUpcomingEvents: true,
  showFeaturedLectures: true,
  showFeaturedContent: true,
};

/*
 * These are the actual homepage visibility controls supported
 * by the backend.
 */
const HOMEPAGE_SECTIONS = [
  {
    key: "showFeaturedContent",
    label: "Featured Islamic Content",
    description:
      "Show the featured Islamic content section on the public homepage.",
    link: "/content",
    linkLabel: "Manage Islamic content",
  },
  {
    key: "showFeaturedLectures",
    label: "Featured Lectures",
    description: "Show the featured lectures section on the public homepage.",
    link: "/lectures",
    linkLabel: "Manage lectures",
  },
  {
    key: "showUpcomingEvents",
    label: "Upcoming Events",
    description: "Show upcoming events and programmes on the public homepage.",
    link: "/events",
    linkLabel: "Manage events",
  },
  {
    key: "showLatestNews",
    label: "Latest News",
    description:
      "Show the latest news and updates section on the public homepage.",
    link: "/news",
    linkLabel: "Manage news",
  },
];

/*
 * These are source-management links only.
 *
 * They do NOT have homepage visibility toggles because the current
 * backend homepage schema does not expose visibility fields for them.
 */
const SOURCE_MODULES = [
  {
    key: "quran",
    label: "Quran",
    description: "Manage structured Surahs, Ayahs and the Quran PDF.",
    link: "/quran",
  },
  {
    key: "media",
    label: "Media Gallery",
    description: "Manage photos, videos and audio media.",
    link: "/media",
  },
  {
    key: "centers",
    label: "Centers",
    description: "Manage the organization center and branch directory.",
    link: "/organization/centers",
  },
  {
    key: "hero",
    label: "Homepage Hero",
    description: "Manage homepage hero title, subtitle, image and CTA.",
    link: "/website/homepage",
  },
];

export function WebsiteSections() {
  const { toast } = useToast();

  const [homepage, setHomepage] = useState(DEFAULT_HOME);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadHomepage();
  }, []);

  async function loadHomepage() {
    try {
      setLoading(true);
      setError("");

      const response = await homepageService.read();

      const data = response?.data ?? response ?? {};

      setHomepage({
        ...DEFAULT_HOME,
        ...data,

        showLatestNews: data?.showLatestNews !== false,

        showUpcomingEvents: data?.showUpcomingEvents !== false,

        showFeaturedLectures: data?.showFeaturedLectures !== false,

        showFeaturedContent: data?.showFeaturedContent !== false,

        highlights: Array.isArray(data?.highlights) ? data.highlights : [],

        sections: Array.isArray(data?.sections) ? data.sections : [],
      });
    } catch (err) {
      console.error("Failed to load website sections:", err);

      setError(err?.message || "Failed to load website section settings.");
    } finally {
      setLoading(false);
    }
  }

  function updateVisibility(key, value) {
    setHomepage((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function saveSections() {
    try {
      setSaving(true);

      /*
       * Only send fields supported by the backend
       * homepage schema.
       *
       * We preserve the existing homepage content so
       * updating section visibility does not accidentally
       * remove hero/intro/highlights/sections data.
       */
      const payload = {
        heroTitle: homepage.heroTitle || "",

        heroSubtitle: homepage.heroSubtitle || "",

        heroImage: homepage.heroImage || "",

        heroCtaLabel: homepage.heroCtaLabel || "",

        heroCtaUrl: homepage.heroCtaUrl || "",

        introHeading: homepage.introHeading || "",

        introText: homepage.introText || "",

        highlights: Array.isArray(homepage.highlights)
          ? homepage.highlights
          : [],

        sections: Array.isArray(homepage.sections) ? homepage.sections : [],

        showLatestNews: homepage.showLatestNews !== false,

        showUpcomingEvents: homepage.showUpcomingEvents !== false,

        showFeaturedLectures: homepage.showFeaturedLectures !== false,

        showFeaturedContent: homepage.showFeaturedContent !== false,
      };

      const response = await homepageService.save(payload);

      const saved = response?.data ?? response ?? payload;

      setHomepage({
        ...DEFAULT_HOME,
        ...saved,

        showLatestNews: saved?.showLatestNews !== false,

        showUpcomingEvents: saved?.showUpcomingEvents !== false,

        showFeaturedLectures: saved?.showFeaturedLectures !== false,

        showFeaturedContent: saved?.showFeaturedContent !== false,

        highlights: Array.isArray(saved?.highlights)
          ? saved.highlights
          : payload.highlights,

        sections: Array.isArray(saved?.sections)
          ? saved.sections
          : payload.sections,
      });

      if (toast?.success) {
        toast.success("Website section settings saved successfully.");
      }
    } catch (err) {
      console.error("Failed to save website sections:", err);

      const message =
        err?.message || "Failed to save website section settings.";

      if (toast?.error) {
        toast.error(message);
      } else {
        console.error(message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />

          <span>Loading website sections...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <h2 className="text-base font-semibold text-red-800">
          Unable to load website sections
        </h2>

        <p className="mt-1 text-sm text-red-700">{error}</p>

        <Button type="button" onClick={loadHomepage} className="mt-4">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Website Sections"
        description="Control which supported content sections are displayed on the public homepage. Content itself remains managed from its respective module."
      />

      {/* =====================================================
          SAVE BAR
      ====================================================== */}

      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-800">
            Homepage visibility
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Changes are saved to the homepage settings.
          </p>
        </div>

        <Button
          type="button"
          onClick={saveSections}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}

          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* =====================================================
          HOMEPAGE VISIBILITY
      ====================================================== */}

      <div className="mb-8">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Homepage Visibility
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            These are the homepage section visibility controls currently
            supported by the backend.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {HOMEPAGE_SECTIONS.map((section) => (
            <Card key={section.key}>
              <CardHeader
                icon={Layers}
                title={section.label}
                description={section.description}
              />

              <CardBody className="space-y-4">
                <Toggle
                  label="Visible on website"
                  checked={homepage[section.key] !== false}
                  onChange={(value) => updateVisibility(section.key, value)}
                />

                <Link
                  to={section.link}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-deep hover:underline"
                >
                  {section.linkLabel}

                  <ArrowRight size={13} />
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>

      {/* =====================================================
          SOURCE MODULES
      ====================================================== */}

      <div className="mb-8">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Source Content
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Manage the actual content used by the public website from its
            dedicated modules.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SOURCE_MODULES.map((module) => (
            <Card key={module.key}>
              <CardHeader
                icon={Layers}
                title={module.label}
                description={module.description}
              />

              <CardBody>
                <Link
                  to={module.link}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-deep hover:underline"
                >
                  Manage content
                  <ArrowRight size={13} />
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>

      {/* =====================================================
          INFORMATION
      ====================================================== */}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <div className="flex gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
            <Layers className="h-4 w-4" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              How this works
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-600">
              Homepage visibility settings are stored inside the shared homepage
              configuration. News, lectures, events and Islamic content remain
              managed from their own content modules, so the same records can be
              reused by the website and mobile application.
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================
          BOTTOM SAVE
      ====================================================== */}

      <div className="mt-6 flex justify-end">
        <Button
          type="button"
          onClick={saveSections}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}

          {saving ? "Saving..." : "Save Section Settings"}
        </Button>
      </div>
    </>
  );
}

export default WebsiteSections;
