import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Archive,
  ArrowLeft,
  CalendarClock,
  Eye,
  Save,
  Send,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import FileUpload from "../../components/upload/FileUpload";
import PublishingPanel from "../../components/content/PublishingPanel";
import RichTextEditor from "../../components/forms/RichTextEditor";

import {
  Input,
  Textarea,
  Select,
  TagInput,
  FormGrid,
} from "../../components/forms/FormControls";

import { LoadingState } from "../../components/common/States";

import newsService from "../../services/newsService";
import { upload } from "../../services/api";

import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { required } from "../../utils/validators";

/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const CATEGORIES = ["Announcement", "Community", "Programme", "General"];

const MAX_EXCERPT_LENGTH = 500;

const empty = {
  title: "",
  excerpt: "",
  content: "",
  category: "General",
  author: "",
  tags: [],
  status: "draft",
  featured: false,
  publishedAt: "",

  /*
   * Existing uploaded image URL.
   */
  featuredImage: null,

  /*
   * New browser File object.
   */
  imageFile: null,
};

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const getId = (item) => {
  return item?.id || item?._id || null;
};

const unwrapData = (response) => {
  return response?.data ?? response;
};

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

export function NewsEditor() {
  const { id } = useParams();

  const isNew = !id || id === "new";

  const navigate = useNavigate();

  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  /*
   * Local image preview URL.
   */
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Form
  |--------------------------------------------------------------------------
  */

  const form = useForm(empty, {
    title: [required],
    excerpt: [required],
  });

  /*
  |--------------------------------------------------------------------------
  | Load existing article
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (isNew) {
      setLoading(false);
      return;
    }

    let active = true;

    const loadArticle = async () => {
      try {
        const response = await newsService.getById(id);

        const article = unwrapData(response);

        if (!active) {
          return;
        }

        if (!article) {
          throw new Error("News article not found.");
        }

        form.setValues({
          ...empty,

          ...article,

          id: getId(article),

          /*
           * Backend field
           */
          title: article.title || "",

          /*
           * Backend:
           * excerpt
           *
           * Legacy fallback:
           * shortDescription / description
           */
          excerpt:
            article.excerpt ||
            article.shortDescription ||
            article.description ||
            "",

          /*
           * Backend:
           * content
           *
           * Legacy fallback:
           * body
           */
          content: article.content || article.body || "",

          category: article.category || "General",

          author: article.author || "",

          tags: Array.isArray(article.tags) ? article.tags : [],

          status: article.status || "draft",

          featured: Boolean(article.featured),

          /*
           * Backend:
           * publishedAt
           *
           * Legacy:
           * publishDate
           */
          publishedAt: article.publishedAt || article.publishDate || "",

          /*
           * Backend:
           * featuredImage
           *
           * Legacy fallbacks included.
           */
          featuredImage:
            article.featuredImage ||
            article.coverImage ||
            article.image ||
            article.cover ||
            null,

          imageFile: null,
        });
      } catch (error) {
        if (active) {
          toast.error(error?.message || "Unable to load article.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadArticle();

    return () => {
      active = false;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  /*
  |--------------------------------------------------------------------------
  | Local image preview
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const file = form.values?.imageFile;

    if (!(file instanceof File)) {
      setImagePreviewUrl(null);
      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);

    setImagePreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [form.values?.imageFile]);

  /*
  |--------------------------------------------------------------------------
  | Image change
  |--------------------------------------------------------------------------
  */

  const handleImageChange = (files) => {
    const file = Array.isArray(files) ? files[0] : files;

    if (!file) {
      form.setValues((current) => ({
        ...current,
        imageFile: null,
      }));

      return;
    }

    if (!(file instanceof File)) {
      toast.error("Invalid image selected.");
      return;
    }

    form.setValues((current) => ({
      ...current,
      imageFile: file,
    }));
  };

  /*
  |--------------------------------------------------------------------------
  | Upload featured image
  |--------------------------------------------------------------------------
  */

  const uploadCoverImage = async (file) => {
    if (!(file instanceof File)) {
      return null;
    }

    const formData = new FormData();

    formData.append("file", file);

    /*
     * Correct backend endpoint:
     *
     * POST /api/v1/admin/uploads/image
     */
    const response = await upload("/admin/uploads/image", formData);

    const data = unwrapData(response);

    if (!data?.url) {
      throw new Error("Image upload succeeded but no image URL was returned.");
    }

    return data;
  };

  /*
  |--------------------------------------------------------------------------
  | Validate article
  |--------------------------------------------------------------------------
  */

  const validateArticle = (values) => {
    const title = values.title?.trim() || "";
    const excerpt = values.excerpt?.trim() || "";

    if (!title) {
      toast.error("Title is required.");
      return false;
    }

    if (!excerpt) {
      toast.error("Excerpt is required.");
      return false;
    }

    if (excerpt.length > MAX_EXCERPT_LENGTH) {
      toast.error(`Excerpt must be ${MAX_EXCERPT_LENGTH} characters or less.`);
      return false;
    }

    return true;
  };

  /*
  |--------------------------------------------------------------------------
  | Prepare backend payload
  |--------------------------------------------------------------------------
  */

  const preparePayload = async (values) => {
    let featuredImage = values.featuredImage || null;

    /*
     * Upload newly selected image first.
     */
    if (values.imageFile instanceof File) {
      const uploaded = await uploadCoverImage(values.imageFile);

      featuredImage = uploaded.url;
    }

    /*
     * IMPORTANT:
     * These fields exactly match backend News service.
     *
     * Backend:
     * title
     * excerpt
     * content
     * featuredImage
     * category
     * author
     * tags
     * status
     * featured
     * publishedAt
     */
    return {
      title: values.title?.trim() || "",

      /*
       * Backend validation:
       * excerpt must be between 1 and 500 characters.
       */
      excerpt: values.excerpt?.trim() || "",

      content: values.content || "",

      category: values.category?.trim() || "General",

      author: values.author?.trim() || "",

      tags: Array.isArray(values.tags) ? values.tags : [],

      status: values.status || "draft",

      featured: Boolean(values.featured),

      publishedAt: values.publishedAt || undefined,

      featuredImage: featuredImage || undefined,
    };
  };

  /*
  |--------------------------------------------------------------------------
  | Persist
  |--------------------------------------------------------------------------
  */

  const persist = async (values) => {
    const payload = await preparePayload(values);

    /*
     * Create
     */
    if (isNew) {
      const response = await newsService.create(payload);

      const created = unwrapData(response);

      const createdId = getId(created);

      if (!createdId) {
        throw new Error("Article was created but no article ID was returned.");
      }

      navigate(`/news/${createdId}`, {
        replace: true,
      });

      return created;
    }

    /*
     * Update
     */
    const response = await newsService.update(id, payload);

    return unwrapData(response);
  };

  /*
  |--------------------------------------------------------------------------
  | Save with status
  |--------------------------------------------------------------------------
  */

  const saveWith = (status, message) =>
    form.handleSubmit(async (values) => {
      try {
        /*
         * Extra frontend validation.
         *
         * This prevents the exact backend error:
         * "excerpt must be between 1 and 500 characters"
         */
        if (!validateArticle(values)) {
          return;
        }

        setSaving(true);

        /*
         * When publishing and no date exists,
         * use current date/time.
         */
        const publishDate =
          status === "published"
            ? values.publishedAt || new Date().toISOString()
            : values.publishedAt;

        const nextValues = {
          ...values,

          status,

          publishedAt: publishDate,

          /*
           * Always trim excerpt before saving.
           */
          excerpt: values.excerpt?.trim() || "",
        };

        /*
         * Keep form state in sync.
         */
        form.setValues(nextValues);

        /*
         * Save to backend.
         */
        await persist(nextValues);

        toast.success(message);
      } catch (error) {
        toast.error(error?.message || "Unable to save article.");
      } finally {
        setSaving(false);
      }
    });

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return <LoadingState label="Loading article…" />;
  }

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <PageHeader
        title={isNew ? "Add News Article" : "Edit News Article"}
        description="Write once. The same article is served to the website and the mobile app news feed."
        actions={
          <>
            {/* Back */}

            <Button
              variant="secondary"
              icon={ArrowLeft}
              onClick={() => navigate("/news")}
              disabled={saving}
            >
              Back
            </Button>

            {/* Preview */}

            <Button
              variant="secondary"
              icon={Eye}
              onClick={() => setPreview(true)}
              disabled={saving}
            >
              Preview
            </Button>

            {/* Save draft */}

            <Button
              variant="secondary"
              icon={Save}
              loading={saving}
              disabled={saving}
              onClick={() => saveWith("draft", "Draft saved.")()}
            >
              Save draft
            </Button>

            {/* Schedule */}

            <Button
              variant="secondary"
              icon={CalendarClock}
              loading={saving}
              disabled={saving}
              onClick={() =>
                saveWith("scheduled", "Article scheduled successfully.")()
              }
            >
              Schedule
            </Button>

            {/* Publish */}

            <Button
              icon={Send}
              loading={saving}
              disabled={saving}
              onClick={() =>
                saveWith("published", "Article published successfully.")()
              }
            >
              Publish
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* ===================================================
            LEFT
        ==================================================== */}

        <div className="space-y-4 lg:col-span-2">
          {/* Article */}

          <Card>
            <CardHeader title="Article" />

            <CardBody className="space-y-4">
              {/* Title */}

              <Input
                label="Title"
                name="title"
                required
                value={form.values.title}
                onChange={form.handleChange}
                error={form.errors.title}
              />

              {/* Excerpt */}

              <div>
                <Textarea
                  label="Excerpt"
                  name="excerpt"
                  required
                  rows={3}
                  value={form.values.excerpt}
                  onChange={form.handleChange}
                  error={form.errors.excerpt}
                  maxLength={MAX_EXCERPT_LENGTH}
                />

                <div className="mt-1 flex justify-end">
                  <span
                    className={`text-xs ${
                      (form.values.excerpt?.length || 0) > MAX_EXCERPT_LENGTH
                        ? "text-red-600"
                        : "text-slate-500"
                    }`}
                  >
                    {form.values.excerpt?.length || 0}/{MAX_EXCERPT_LENGTH}
                  </span>
                </div>
              </div>

              {/* Category + Author */}

              <FormGrid>
                <Select
                  label="Category"
                  name="category"
                  value={form.values.category}
                  onChange={form.handleChange}
                  options={CATEGORIES}
                />

                <Input
                  label="Author"
                  name="author"
                  value={form.values.author}
                  onChange={form.handleChange}
                />
              </FormGrid>

              {/* Tags */}

              <TagInput
                label="Tags"
                value={form.values.tags || []}
                onChange={(value) => form.setValue("tags", value)}
              />
            </CardBody>
          </Card>

          {/* Full article */}

          <Card>
            <CardHeader
              title="Full article"
              description="Headings, bold, italic, lists, links and rich article content."
            />

            <CardBody>
              <RichTextEditor
                value={form.values.content}
                onChange={(value) => form.setValue("content", value)}
              />
            </CardBody>
          </Card>
        </div>

        {/* ===================================================
            RIGHT
        ==================================================== */}

        <div className="space-y-4">
          {/* Publishing */}

          <PublishingPanel
            status={form.values.status}
            onStatusChange={(value) => form.setValue("status", value)}
            publishDate={form.values.publishedAt}
            onPublishDateChange={(value) => form.setValue("publishedAt", value)}
            featured={form.values.featured}
            onFeaturedChange={(value) => form.setValue("featured", value)}
            extra={
              <Button
                variant="secondary"
                size="sm"
                icon={Archive}
                className="w-full justify-center"
                disabled={saving}
                loading={saving}
                onClick={() =>
                  saveWith("archived", "Article archived successfully.")()
                }
              >
                Archive article
              </Button>
            }
          />

          {/* Featured image */}

          <Card>
            <CardHeader
              title="Featured image"
              description="Upload the image used for the article on the website and mobile app."
            />

            <CardBody className="space-y-3">
              <FileUpload
                type="image"
                maxSizeMb={8}
                multiple={false}
                onChange={handleImageChange}
              />

              {/* Local selected image */}

              {imagePreviewUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <img
                    src={imagePreviewUrl}
                    alt="Selected article cover"
                    className="h-48 w-full object-cover"
                  />
                </div>
              )}

              {/* Existing image */}

              {!imagePreviewUrl && form.values.featuredImage && (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <img
                    src={form.values.featuredImage}
                    alt={form.values.title || "Article cover"}
                    className="h-48 w-full object-cover"
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* =====================================================
          PREVIEW MODAL
      ====================================================== */}

      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title="Article preview"
        size="lg"
      >
        <article className="space-y-4">
          {/* Image */}

          {(imagePreviewUrl || form.values.featuredImage) && (
            <div className="overflow-hidden rounded-xl">
              <img
                src={imagePreviewUrl || form.values.featuredImage}
                alt={form.values.title || "Article"}
                className="max-h-[360px] w-full object-cover"
              />
            </div>
          )}

          {/* Title */}

          <h2 className="text-2xl font-semibold text-forest-900">
            {form.values.title || "Untitled article"}
          </h2>

          {/* Meta */}

          <p className="text-sm text-slate-500">
            {form.values.author || "Unknown author"} ·{" "}
            {form.values.publishedAt
              ? new Date(form.values.publishedAt).toLocaleDateString()
              : "Not published"}
          </p>

          {/* Description */}

          <p className="text-sm leading-6 text-slate-600">
            {form.values.excerpt || "No excerpt."}
          </p>

          {/* Body */}

          <div
            className="rte-content text-sm leading-7 text-slate-700"
            dangerouslySetInnerHTML={{
              __html: form.values.content || "<p>No article content yet.</p>",
            }}
          />
        </article>
      </Modal>
    </>
  );
}

export default NewsEditor;
