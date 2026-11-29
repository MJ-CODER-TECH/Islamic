import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FileText, Save, Send, UploadCloud } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import FileUpload from "../../components/upload/FileUpload";
import {
  Input,
  Textarea,
  Select,
  TagInput,
  FormGrid,
} from "../../components/forms/FormControls";
import { LoadingState } from "../../components/common/States";

import { bookService, bookCategoryService } from "../../services/booksService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { required } from "../../utils/validators";

import { BOOK_LANGUAGES, getCoverUrl, getPdfUrl } from "./BookList";

const empty = {
  title: "",
  slug: "",
  subtitle: "",
  author: "",
  description: "",
  language: "en",
  category: "",
  publisher: "",
  publishedYear: new Date().getFullYear(),
  totalPages: 0,
  totalChapters: 0,
  isFeatured: false,
  sortOrder: 0,
  tags: [],
  status: "draft",

  // Read-only URLs coming from the backend
  coverUrl: null,
  pdfUrl: null,

  // Local-only browser File objects
  coverFile: null,
  pdfFile: null,
};

// Only these keys are sent to the JSON book API.
const PAYLOAD_KEYS = [
  "title",
  "slug",
  "subtitle",
  "author",
  "description",
  "language",
  "category",
  "publisher",
  "publishedYear",
  "totalPages",
  "totalChapters",
  "isFeatured",
  "sortOrder",
  "tags",
  "status",
];

const NUMBER_KEYS = [
  "publishedYear",
  "totalPages",
  "totalChapters",
  "sortOrder",
];

const getId = (item) => item?.id || item?._id;

const unwrapData = (response) => response?.data ?? response;

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

const STATUSES = ["draft", "published", "archived"];

export function BookEditor() {
  const { id } = useParams();
  const isNew = !id || id === "new";

  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);
  const [uploading, setUploading] = useState(false);
  const [categories, setCategories] = useState([]);

  const form = useForm(empty, {
    title: [required],
    author: [required],
  });

  // =========================================================
  // CATEGORIES (for the category select)
  // =========================================================

  useEffect(() => {
    bookCategoryService
      .list()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  // =========================================================
  // LOAD EXISTING BOOK
  // =========================================================

  const loadBook = async (bookId) => {
    const response = await bookService.getById(bookId);
    const book = unwrapData(response);

    if (!book) {
      toast.error("Book not found.");
      navigate("/books");
      return;
    }

    form.setValues({
      ...empty,
      ...book,
      category: book.category?._id || book.category || "",
      tags: Array.isArray(book.tags) ? book.tags : [],
      coverUrl: getCoverUrl(book),
      pdfUrl: getPdfUrl(book),
      coverFile: null,
      pdfFile: null,
    });
  };

  useEffect(() => {
    if (isNew) {
      form.setValues({ ...empty });
      return;
    }

    let active = true;

    setLoading(true);

    loadBook(id)
      .catch((error) => {
        if (active) toast.error(error?.message || "Unable to load book.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  // =========================================================
  // BUILD JSON PAYLOAD
  // =========================================================

  const buildPayload = (values) => {
    const payload = {};

    PAYLOAD_KEYS.forEach((key) => {
      payload[key] = values[key];
    });

    NUMBER_KEYS.forEach((key) => {
      payload[key] = Number(payload[key]) || 0;
    });

    payload.slug = payload.slug?.trim() || slugify(payload.title);
    payload.tags = Array.isArray(payload.tags) ? payload.tags : [];

    return payload;
  };

  // =========================================================
  // SAVE / UPDATE BOOK
  // =========================================================
  //
  // The backend has dedicated upload routes
  //   POST /admin/books/:id/cover
  //   POST /admin/books/:id/pdf
  // so: save the book JSON first, then upload each selected file.
  // =========================================================

  const persist = async (values) => {
    if (!values.category) {
      throw new Error("Please select a category.");
    }

    setUploading(true);

    try {
      const payload = buildPayload(values);

      let bookId = id;

      if (isNew) {
        const created = unwrapData(await bookService.create(payload));

        bookId = getId(created);

        if (!bookId) {
          throw new Error("Book was created but no book ID was returned.");
        }
      } else {
        await bookService.update(id, payload);
      }

      if (values.coverFile instanceof File) {
        await bookService.uploadCover(bookId, values.coverFile);
      }

      if (values.pdfFile instanceof File) {
        await bookService.uploadPdf(bookId, values.pdfFile);
      }

      if (isNew) {
        navigate(`/books/${bookId}`, { replace: true });
      } else {
        await loadBook(bookId);
      }
    } finally {
      setUploading(false);
    }
  };

  // =========================================================
  // SAVE DRAFT
  // =========================================================

  const save = form.handleSubmit(async (values) => {
    try {
      await persist(values);
      toast.success("Book saved successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to save book.");
    }
  });

  // =========================================================
  // PUBLISH
  // =========================================================

  const publish = form.handleSubmit(async (values) => {
    try {
      const payload = { ...values, status: "published" };

      form.setValues(payload);

      await persist(payload);

      toast.success("Book published successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to publish book.");
    }
  });

  // =========================================================
  // FILE CHANGE HANDLERS
  // =========================================================

  const handleCoverChange = (file) => {
    form.setValues((current) => ({
      ...current,
      coverFile: file instanceof File ? file : null,
    }));
  };

  const handlePdfChange = (event) => {
    const file = event.target.files?.[0] || null;

    form.setValues((current) => ({
      ...current,
      pdfFile: file,
    }));
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return <LoadingState label="Loading book…" />;
  }

  // =========================================================
  // UI
  // =========================================================

  const busy = form.submitting || uploading;

  return (
    <>
      <PageHeader
        title={isNew ? "Add Book" : "Edit Book"}
        description="Add the book details, then upload the cover and PDF. The stored files are used by the website and mobile application."
        actions={
          <>
            <Button
              variant="secondary"
              icon={ArrowLeft}
              onClick={() => navigate("/books")}
              disabled={uploading}
            >
              Back
            </Button>

            <Button
              variant="secondary"
              icon={Save}
              loading={busy}
              onClick={save}
              disabled={uploading}
            >
              Save draft
            </Button>

            <Button
              icon={Send}
              loading={busy}
              onClick={publish}
              disabled={uploading}
            >
              Publish
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* ===================================================
            MAIN COLUMN
        ==================================================== */}

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Book details" />

            <CardBody className="space-y-4">
              <Input
                label="Book title"
                name="title"
                required
                value={form.values.title}
                onChange={form.handleChange}
                error={form.errors.title}
              />

              <FormGrid>
                <Input
                  label="Subtitle"
                  name="subtitle"
                  value={form.values.subtitle}
                  onChange={form.handleChange}
                />

                <Input
                  label="Slug"
                  name="slug"
                  value={form.values.slug}
                  onChange={form.handleChange}
                  hint="Leave empty to generate it from the title."
                />
              </FormGrid>

              <FormGrid>
                <Input
                  label="Author"
                  name="author"
                  required
                  value={form.values.author}
                  onChange={form.handleChange}
                  error={form.errors.author}
                />

                <Input
                  label="Publisher"
                  name="publisher"
                  value={form.values.publisher}
                  onChange={form.handleChange}
                />
              </FormGrid>

              <Textarea
                label="Description"
                name="description"
                value={form.values.description}
                onChange={form.handleChange}
              />

              <FormGrid>
                <Select
                  label="Category"
                  name="category"
                  value={form.values.category}
                  onChange={form.handleChange}
                  placeholder="Select category"
                  options={categories.map((c) => ({
                    value: c._id,
                    label: c.name,
                  }))}
                />

                <Select
                  label="Language"
                  name="language"
                  value={form.values.language}
                  onChange={form.handleChange}
                  options={BOOK_LANGUAGES}
                />
              </FormGrid>

              <FormGrid>
                <Input
                  label="Published year"
                  name="publishedYear"
                  type="number"
                  value={form.values.publishedYear}
                  onChange={form.handleChange}
                />

                <Input
                  label="Total pages"
                  name="totalPages"
                  type="number"
                  value={form.values.totalPages}
                  onChange={form.handleChange}
                />
              </FormGrid>

              <FormGrid>
                <Input
                  label="Total chapters"
                  name="totalChapters"
                  type="number"
                  value={form.values.totalChapters}
                  onChange={form.handleChange}
                />

                <Input
                  label="Sort order"
                  name="sortOrder"
                  type="number"
                  value={form.values.sortOrder}
                  onChange={form.handleChange}
                  hint="Lower numbers appear first."
                />
              </FormGrid>

              <TagInput
                label="Tags"
                value={form.values.tags || []}
                onChange={(value) => form.setValue("tags", value)}
              />
            </CardBody>
          </Card>

          {/* =================================================
              PDF
          ================================================== */}

          <Card>
            <CardHeader
              title="Book PDF"
              description="Upload the PDF. It is uploaded when you save the book."
            />

            <CardBody className="space-y-4">
              <input
                type="file"
                accept="application/pdf"
                onChange={handlePdfChange}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
              />

              {form.values.pdfFile && (
                <p className="text-xs text-slate-500">
                  Selected: {form.values.pdfFile.name} — will upload on save.
                </p>
              )}

              {form.values.pdfUrl && (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <FileText size={18} className="text-emerald-600" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500">
                      Current PDF
                    </p>

                    <a
                      href={form.values.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-xs text-emerald-700 hover:underline"
                    >
                      {form.values.pdfUrl}
                    </a>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          {uploading && (
            <Card>
              <CardBody>
                <div className="flex items-center gap-3">
                  <UploadCloud size={20} className="text-emerald-600" />

                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      Uploading files…
                    </p>

                    <p className="text-xs text-slate-500">
                      Please wait until the book and its files are saved.
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}
        </div>

        {/* ===================================================
            SIDEBAR
        ==================================================== */}

        <div className="space-y-4">
          <Card>
            <CardHeader title="Publishing" />

            <CardBody className="space-y-4">
              <Select
                label="Status"
                name="status"
                value={form.values.status}
                onChange={form.handleChange}
                options={STATUSES}
              />

              <label className="flex items-center gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.values.isFeatured)}
                  onChange={(event) =>
                    form.setValue("isFeatured", event.target.checked)
                  }
                />
                Featured book
              </label>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Cover image"
              description="Upload JPG, JPEG, PNG or WebP."
            />

            <CardBody className="space-y-3">
              <FileUpload
                type="image"
                maxSizeMb={5}
                onChange={handleCoverChange}
              />

              {form.values.coverUrl && (
                <div className="overflow-hidden rounded-lg border border-slate-200">
                  <img
                    src={form.values.coverUrl}
                    alt="Book cover"
                    className="aspect-[3/4] w-full object-cover"
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

export default BookEditor;
