import { Save, Upload, Image as ImageIcon } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import { LoadingState } from "../../components/common/States";
import useDocument from "../../hooks/useDocument";
import { seoService } from "../../services/websiteService";
import { upload } from "../../services/api";
import { useToast } from "../../context/ToastContext";

const DEFAULT_SEO = {
  siteName: "",
  defaultTitle: "",
  titleTemplate: "",
  defaultDescription: "",
  keywords: [],
  ogImage: "",
  twitterHandle: "",
  canonicalBaseUrl: "",
  robots: "index, follow",
  googleSiteVerification: "",
};

const ROBOTS_OPTIONS = [
  "index, follow",
  "noindex, follow",
  "index, nofollow",
  "noindex, nofollow",
];

export function SeoSettings() {
  const { data, setData, setField, loading, saving, save } = useDocument(
    seoService,
    DEFAULT_SEO,
  );

  const toast = useToast();

  const seo = {
    ...DEFAULT_SEO,
    ...(data || {}),
    keywords: Array.isArray(data?.keywords) ? data.keywords : [],
  };

  const onSave = async () => {
    try {
      await save();
      toast?.success?.("SEO settings saved.");
    } catch (error) {
      toast?.error?.(error?.message || "Failed to save SEO settings.");
    }
  };

  const addKeyword = (value) => {
    const keyword = value.trim();

    if (!keyword) return;

    const exists = seo.keywords.some(
      (item) => String(item).toLowerCase() === keyword.toLowerCase(),
    );

    if (exists) return;

    setField("keywords", [...seo.keywords, keyword]);
  };

  const removeKeyword = (index) => {
    setField(
      "keywords",
      seo.keywords.filter((_, i) => i !== index),
    );
  };

  const handleKeywordKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();

      addKeyword(event.currentTarget.value);

      event.currentTarget.value = "";
    }
  };

  const uploadOgImage = async (file) => {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      toast?.error?.("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    const maxSize = 4 * 1024 * 1024;

    if (file.size > maxSize) {
      toast?.error?.("OG image must be smaller than 4 MB.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await upload("/admin/uploads/image", formData);

      const result = response?.data ?? response;

      const imageUrl =
        result?.url ||
        result?.fileUrl ||
        result?.path ||
        result?.location ||
        "";

      if (!imageUrl) {
        throw new Error("Upload succeeded but no image URL was returned.");
      }

      setField("ogImage", imageUrl);

      toast?.success?.("Open Graph image uploaded.");
    } catch (error) {
      toast?.error?.(error?.message || "Failed to upload Open Graph image.");
    }
  };

  if (loading) {
    return <LoadingState label="Loading SEO settings…" />;
  }

  return (
    <>
      <PageHeader
        title="SEO Settings"
        description="Default metadata used by the public website."
        actions={
          <Button icon={Save} loading={saving} onClick={onSave}>
            Save changes
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* METADATA */}

        <Card className="lg:col-span-2">
          <CardHeader
            title="Metadata"
            description="Default search-engine metadata for the website."
          />

          <CardBody className="space-y-4">
            {/* SITE NAME */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Site name
              </label>

              <input
                type="text"
                value={seo.siteName}
                onChange={(e) => setField("siteName", e.target.value)}
                placeholder="Sunni Dawate Islami"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* DEFAULT TITLE */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Default title
              </label>

              <input
                type="text"
                value={seo.defaultTitle}
                onChange={(e) => setField("defaultTitle", e.target.value)}
                placeholder="Sunni Dawate Islami"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />

              <p className="mt-1 text-xs text-slate-500">
                Used when a page does not provide its own title.
              </p>
            </div>

            {/* TITLE TEMPLATE */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Title template
              </label>

              <input
                type="text"
                value={seo.titleTemplate}
                onChange={(e) => setField("titleTemplate", e.target.value)}
                placeholder="%s | Sunni Dawate Islami"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />

              <p className="mt-1 text-xs text-slate-500">
                Use <code>%s</code> where the individual page title should
                appear.
              </p>
            </div>

            {/* DESCRIPTION */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Default description
              </label>

              <textarea
                rows={4}
                value={seo.defaultDescription}
                onChange={(e) => setField("defaultDescription", e.target.value)}
                placeholder="Default description for search engines and link previews."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />

              <p className="mt-1 text-xs text-slate-500">
                Keep the description concise and relevant to the website.
              </p>
            </div>

            {/* KEYWORDS */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Keywords
              </label>

              <input
                type="text"
                placeholder="Type a keyword and press Enter"
                onKeyDown={handleKeywordKeyDown}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />

              {seo.keywords.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {seo.keywords.map((keyword, index) => (
                    <div
                      key={`${keyword}-${index}`}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                    >
                      <span>{keyword}</span>

                      <button
                        type="button"
                        onClick={() => removeKeyword(index)}
                        className="font-semibold text-slate-400 hover:text-red-600"
                        aria-label={`Remove ${keyword}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-1 text-xs text-slate-500">
                Press Enter or comma after each keyword.
              </p>
            </div>

            {/* CANONICAL */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Canonical base URL
              </label>

              <input
                type="url"
                value={seo.canonicalBaseUrl}
                onChange={(e) => setField("canonicalBaseUrl", e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* ROBOTS */}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Robots
              </label>

              <select
                value={seo.robots}
                onChange={(e) => setField("robots", e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                {ROBOTS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>

        {/* SOCIAL / VERIFICATION */}

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Social metadata"
              description="Optional social profile metadata."
            />

            <CardBody className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Twitter / X handle
                </label>

                <input
                  type="text"
                  value={seo.twitterHandle}
                  onChange={(e) => setField("twitterHandle", e.target.value)}
                  placeholder="@username"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </CardBody>
          </Card>

          {/* OG IMAGE */}

          <Card>
            <CardHeader
              title="Open Graph image"
              description="Image used when website pages are shared on social platforms."
            />

            <CardBody className="space-y-4">
              {seo.ogImage ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={seo.ogImage}
                    alt="Open Graph preview"
                    className="aspect-video w-full object-cover"
                  />

                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 p-3">
                    <span className="truncate text-xs text-slate-500">
                      {seo.ogImage}
                    </span>

                    <button
                      type="button"
                      onClick={() => setField("ogImage", "")}
                      className="shrink-0 text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
                  <div className="text-center">
                    <ImageIcon
                      size={30}
                      className="mx-auto mb-2 text-slate-400"
                    />

                    <p className="text-sm text-slate-500">
                      No OG image uploaded
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Upload size={15} />
                  Upload image
                </label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (file) {
                      uploadOgImage(file);
                    }

                    e.target.value = "";
                  }}
                  className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-sm text-slate-600 file:mr-4 file:border-0 file:bg-slate-100 file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                />

                <p className="mt-1 text-xs text-slate-500">
                  JPG, PNG or WebP. Maximum size: 4 MB.
                </p>
              </div>

              {/* MANUAL URL */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Or enter image URL
                </label>

                <input
                  type="url"
                  value={seo.ogImage}
                  onChange={(e) => setField("ogImage", e.target.value)}
                  placeholder="https://example.com/og-image.jpg"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </CardBody>
          </Card>

          {/* GOOGLE VERIFICATION */}

          <Card>
            <CardHeader
              title="Search verification"
              description="Optional verification token for search tools."
            />

            <CardBody>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Google site verification
              </label>

              <input
                type="text"
                value={seo.googleSiteVerification}
                onChange={(e) =>
                  setField("googleSiteVerification", e.target.value)
                }
                placeholder="Verification token"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

export default SeoSettings;
