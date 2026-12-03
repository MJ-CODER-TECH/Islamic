import { useEffect, useState } from "react";
import {
  BookOpen,
  FolderOpen,
  Headphones,
  Layers3,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { booksApi } from "../../services/booksService";

const tabs = [
  { id: "books", label: "Books", icon: BookOpen },
  { id: "categories", label: "Categories", icon: FolderOpen },
  { id: "chapters", label: "Chapters", icon: Layers3 },
  { id: "audio", label: "Audio", icon: Headphones },
];

const emptyBook = {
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
};

const emptyCategory = {
  name: "",
  slug: "",
  description: "",
  sortOrder: 0,
  isActive: true,
};

const emptyChapter = {
  book: "",
  chapterNumber: 1,
  title: "",
  description: "",
  pageStart: 1,
  pageEnd: 1,
  isFree: false,
  isPublished: true,
  sortOrder: 0,
};

const emptyAudio = {
  book: "",
  chapter: "",
  title: "",
  url: "",
  trackNumber: 1,
  sortOrder: 0,
  status: "draft",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-500";

const labelClass = "mb-2 block text-xs font-medium text-gray-400";

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151d2c] shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-white/10 bg-[#151d2c] px-6 py-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X size={19} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

export default function BooksPage() {
  const [activeTab, setActiveTab] = useState("books");
  const [items, setItems] = useState([]);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [files, setFiles] = useState({ cover: null, pdf: null, audio: null });

  const [form, setForm] = useState(emptyBook);

  const config = {
    books: {
      api: booksApi.books,
      empty: emptyBook,
      title: "Books",
    },
    categories: {
      api: booksApi.categories,
      empty: emptyCategory,
      title: "Categories",
    },
    chapters: {
      api: booksApi.chapters,
      empty: emptyChapter,
      title: "Chapters",
    },
    audio: {
      api: booksApi.audio,
      empty: emptyAudio,
      title: "Audio Tracks",
    },
  };

  const loadBooksAndCategories = async () => {
    try {
      const [bookResponse, categoryResponse] = await Promise.all([
        booksApi.books.list({ limit: 100 }),
        booksApi.categories.list({ limit: 100 }),
      ]);

      setBooks(bookResponse.data?.items || bookResponse.data || []);
      setCategories(
        categoryResponse.data?.items || categoryResponse.data || [],
      );
    } catch {
      // The active tab displays its own API error.
    }
  };

  const loadItems = async () => {
    setLoading(true);
    setError("");

    try {
      const params = { limit: 100 };
      const response = await config[activeTab].api.list(params);
      const result = response.data?.items || response.data || [];
      setItems(Array.isArray(result) ? result : []);
    } catch (err) {
      setItems([]);
      setError(err.response?.data?.message || "Unable to load records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    loadBooksAndCategories();
  }, [activeTab]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...config[activeTab].empty });
    setFiles({ cover: null, pdf: null, audio: null });
    setError("");
    setModal(true);
  };

  const openEdit = (item) => {
    setEditing(item._id);
    const values = { ...config[activeTab].empty };

    Object.keys(values).forEach((key) => {
      if (item[key] !== undefined && item[key] !== null) {
        values[key] = item[key];
      }
    });

    if (activeTab === "chapters" || activeTab === "audio") {
      values.book = item.book?._id || item.book || "";
      if ("chapter" in values) {
        values.chapter = item.chapter?._id || item.chapter || "";
      }
    }

    setForm(values);
    setFiles({ cover: null, pdf: null, audio: null });
    setError("");
    setModal(true);
  };

  const change = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = { ...form };

      if (activeTab === "books") {
        payload.tags = Array.isArray(payload.tags)
          ? payload.tags
          : String(payload.tags || "")
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean);
      }

      if (editing) {
        await config[activeTab].api.update(editing, payload);
      } else {
        await config[activeTab].api.create(payload);
      }

      setModal(false);
      setNotice(`${config[activeTab].title} saved successfully.`);
      await loadItems();
      await loadBooksAndCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save record.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.title || item.name}"?`)) return;

    try {
      await config[activeTab].api.remove(item._id);
      setNotice("Record deleted successfully.");
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed.");
    }
  };

  const uploadFile = async (kind, item) => {
    const file = files[kind];
    if (!file) {
      setError(`Select a ${kind} file first.`);
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (kind === "cover") await booksApi.uploadCover(item._id, file);
      if (kind === "pdf") await booksApi.uploadPdf(item._id, file);
      if (kind === "audio") await booksApi.uploadAudio(item._id, file);

      setNotice(`${kind.toUpperCase()} uploaded successfully.`);
      setFiles((previous) => ({ ...previous, [kind]: null }));
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || `${kind} upload failed.`);
    } finally {
      setSaving(false);
    }
  };

  const filteredItems = items.filter((item) =>
    [item.title, item.name, item.slug, item.author]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const titleFor = (item) => item.title || item.name || "Untitled";

  const statusFor = (item) =>
    item.status || (item.isActive ? "active" : "inactive");

  return (
    <div className="min-h-screen bg-[#0b1120] p-4 text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400">
              Learning Quran Administration
            </p>
            <h1 className="text-3xl font-bold tracking-tight">Books Library</h1>
            <p className="mt-2 text-sm text-gray-400">
              Manage books, categories, chapters and audio content.
            </p>
          </div>

          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold hover:bg-emerald-500"
          >
            <Plus size={18} /> Add {config[activeTab].title.slice(0, -1)}
          </button>
        </div>

        {notice && (
          <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {notice}
          </div>
        )}

        {error && !modal && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id);
                setSearch("");
                setNotice("");
                setError("");
              }}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                activeTab === id
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-white/10 bg-[#111a2b] hover:bg-white/5"
              }`}
            >
              <span
                className={`rounded-xl p-3 ${activeTab === id ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-gray-400"}`}
              >
                <Icon size={20} />
              </span>
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="text-xs text-gray-500">
                  {id === "books"
                    ? books.length
                    : id === "categories"
                      ? categories.length
                      : ""}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a2b]">
          <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold">{config[activeTab].title}</h2>
              <p className="mt-1 text-xs text-gray-500">
                {filteredItems.length} records
              </p>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  size={17}
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search records..."
                  className={`${inputClass} pl-10`}
                />
              </div>
              <button
                onClick={loadItems}
                className="rounded-xl border border-white/10 px-4 text-gray-300 hover:bg-white/5"
                title="Refresh"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4">Name / Title</th>
                  <th className="px-5 py-4">Details</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Created</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-5 py-12 text-center text-gray-400"
                    >
                      Loading records...
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      No records found.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr key={item._id} className="hover:bg-white/[0.025]">
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {titleFor(item)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.slug || item._id}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-gray-400">
                        {activeTab === "books" &&
                          `${item.author || "No author"} · ${item.language || "—"}`}
                        {activeTab === "categories" &&
                          (item.description || "Category")}
                        {activeTab === "chapters" &&
                          `Chapter ${item.chapterNumber || "—"}`}
                        {activeTab === "audio" &&
                          `Track ${item.trackNumber || "—"}`}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-gray-300">
                          {statusFor(item)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-500">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEdit(item)}
                            className="rounded-lg p-2 text-gray-400 hover:bg-emerald-500/10 hover:text-emerald-400"
                            title="Edit"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => remove(item)}
                            className="rounded-lg p-2 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {modal && (
          <Modal
            title={`${editing ? "Edit" : "Create"} ${config[activeTab].title.slice(0, -1)}`}
            onClose={() => setModal(false)}
          >
            <form onSubmit={save} className="space-y-5">
              {error && (
                <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              {activeTab === "books" && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Book title">
                      <input
                        required
                        className={inputClass}
                        value={form.title}
                        onChange={(e) => change("title", e.target.value)}
                      />
                    </Field>
                    <Field label="Slug">
                      <input
                        required
                        className={inputClass}
                        value={form.slug}
                        onChange={(e) => change("slug", e.target.value)}
                      />
                    </Field>
                    <Field label="Subtitle">
                      <input
                        className={inputClass}
                        value={form.subtitle}
                        onChange={(e) => change("subtitle", e.target.value)}
                      />
                    </Field>
                    <Field label="Author">
                      <input
                        className={inputClass}
                        value={form.author}
                        onChange={(e) => change("author", e.target.value)}
                      />
                    </Field>
                    <Field label="Language">
                      <input
                        className={inputClass}
                        value={form.language}
                        onChange={(e) => change("language", e.target.value)}
                      />
                    </Field>
                    <Field label="Category">
                      <select
                        required
                        className={inputClass}
                        value={form.category?._id || form.category || ""}
                        onChange={(e) => change("category", e.target.value)}
                      >
                        <option value="">Select category</option>
                        {categories.map((category) => (
                          <option key={category._id} value={category._id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Publisher">
                      <input
                        className={inputClass}
                        value={form.publisher}
                        onChange={(e) => change("publisher", e.target.value)}
                      />
                    </Field>
                    <Field label="Published year">
                      <input
                        type="number"
                        className={inputClass}
                        value={form.publishedYear}
                        onChange={(e) =>
                          change("publishedYear", Number(e.target.value))
                        }
                      />
                    </Field>
                    <Field label="Total pages">
                      <input
                        type="number"
                        className={inputClass}
                        value={form.totalPages}
                        onChange={(e) =>
                          change("totalPages", Number(e.target.value))
                        }
                      />
                    </Field>
                    <Field label="Total chapters">
                      <input
                        type="number"
                        className={inputClass}
                        value={form.totalChapters}
                        onChange={(e) =>
                          change("totalChapters", Number(e.target.value))
                        }
                      />
                    </Field>
                  </div>
                  <Field label="Description">
                    <textarea
                      rows="3"
                      className={inputClass}
                      value={form.description}
                      onChange={(e) => change("description", e.target.value)}
                    />
                  </Field>
                  <Field label="Tags (comma separated)">
                    <input
                      className={inputClass}
                      value={
                        Array.isArray(form.tags)
                          ? form.tags.join(", ")
                          : form.tags
                      }
                      onChange={(e) => change("tags", e.target.value)}
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Status">
                      <select
                        className={inputClass}
                        value={form.status}
                        onChange={(e) => change("status", e.target.value)}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </Field>
                    <Field label="Sort order">
                      <input
                        type="number"
                        className={inputClass}
                        value={form.sortOrder}
                        onChange={(e) =>
                          change("sortOrder", Number(e.target.value))
                        }
                      />
                    </Field>
                  </div>
                  <label className="flex items-center gap-3 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => change("isFeatured", e.target.checked)}
                    />
                    Featured book
                  </label>
                </>
              )}

              {activeTab === "categories" && (
                <>
                  <Field label="Category name">
                    <input
                      required
                      className={inputClass}
                      value={form.name}
                      onChange={(e) => change("name", e.target.value)}
                    />
                  </Field>
                  <Field label="Slug">
                    <input
                      required
                      className={inputClass}
                      value={form.slug}
                      onChange={(e) => change("slug", e.target.value)}
                    />
                  </Field>
                  <Field label="Description">
                    <textarea
                      className={inputClass}
                      rows="3"
                      value={form.description}
                      onChange={(e) => change("description", e.target.value)}
                    />
                  </Field>
                  <Field label="Sort order">
                    <input
                      type="number"
                      className={inputClass}
                      value={form.sortOrder}
                      onChange={(e) =>
                        change("sortOrder", Number(e.target.value))
                      }
                    />
                  </Field>
                  <label className="flex items-center gap-3 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => change("isActive", e.target.checked)}
                    />
                    Active category
                  </label>
                </>
              )}

              {(activeTab === "chapters" || activeTab === "audio") && (
                <>
                  <Field label="Book">
                    <select
                      required
                      className={inputClass}
                      value={form.book?._id || form.book || ""}
                      onChange={(e) => change("book", e.target.value)}
                    >
                      <option value="">Select book</option>
                      {books.map((book) => (
                        <option key={book._id} value={book._id}>
                          {book.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {activeTab === "chapters" ? (
                    <>
                      <Field label="Chapter number">
                        <input
                          required
                          type="number"
                          className={inputClass}
                          value={form.chapterNumber}
                          onChange={(e) =>
                            change("chapterNumber", Number(e.target.value))
                          }
                        />
                      </Field>
                      <Field label="Chapter title">
                        <input
                          required
                          className={inputClass}
                          value={form.title}
                          onChange={(e) => change("title", e.target.value)}
                        />
                      </Field>
                      <Field label="Description">
                        <textarea
                          className={inputClass}
                          rows="3"
                          value={form.description}
                          onChange={(e) =>
                            change("description", e.target.value)
                          }
                        />
                      </Field>
                      <div className="grid grid-cols-2 gap-4">
                        <Field label="Page start">
                          <input
                            type="number"
                            className={inputClass}
                            value={form.pageStart}
                            onChange={(e) =>
                              change("pageStart", Number(e.target.value))
                            }
                          />
                        </Field>
                        <Field label="Page end">
                          <input
                            type="number"
                            className={inputClass}
                            value={form.pageEnd}
                            onChange={(e) =>
                              change("pageEnd", Number(e.target.value))
                            }
                          />
                        </Field>
                      </div>
                      <label className="flex items-center gap-3 text-sm text-gray-300">
                        <input
                          type="checkbox"
                          checked={form.isFree}
                          onChange={(e) => change("isFree", e.target.checked)}
                        />{" "}
                        Free chapter
                      </label>
                      <label className="flex items-center gap-3 text-sm text-gray-300">
                        <input
                          type="checkbox"
                          checked={form.isPublished}
                          onChange={(e) =>
                            change("isPublished", e.target.checked)
                          }
                        />{" "}
                        Published
                      </label>
                    </>
                  ) : (
                    <>
                      <Field label="Chapter (optional)">
                        <select
                          className={inputClass}
                          value={form.chapter?._id || form.chapter || ""}
                          onChange={(e) => change("chapter", e.target.value)}
                        >
                          <option value="">Whole book audio</option>
                          {items
                            .filter(
                              (item) =>
                                item.book?._id === form.book ||
                                item.book === form.book,
                            )
                            .map((chapter) => (
                              <option key={chapter._id} value={chapter._id}>
                                {chapter.title}
                              </option>
                            ))}
                        </select>
                      </Field>
                      <Field label="Audio title">
                        <input
                          required
                          className={inputClass}
                          value={form.title}
                          onChange={(e) => change("title", e.target.value)}
                        />
                      </Field>
                      <Field label="Audio URL">
                        <input
                          required
                          type="url"
                          className={inputClass}
                          value={form.url}
                          onChange={(e) => change("url", e.target.value)}
                          placeholder="https://..."
                        />
                      </Field>
                      <div className="grid grid-cols-2 gap-4">
                        <Field label="Track number">
                          <input
                            type="number"
                            className={inputClass}
                            value={form.trackNumber}
                            onChange={(e) =>
                              change("trackNumber", Number(e.target.value))
                            }
                          />
                        </Field>
                        <Field label="Status">
                          <select
                            className={inputClass}
                            value={form.status}
                            onChange={(e) => change("status", e.target.value)}
                          >
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="archived">Archived</option>
                          </select>
                        </Field>
                      </div>
                    </>
                  )}
                </>
              )}

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  disabled={saving}
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold hover:bg-emerald-500 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {activeTab === "books" && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {items.map((book) => (
              <div
                key={book._id}
                className="rounded-2xl border border-white/10 bg-[#111a2b] p-5"
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">{book.title}</h3>
                    <p className="mt-1 text-xs text-gray-500">{book._id}</p>
                  </div>
                  <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-gray-300">
                    {book.status}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {["cover", "pdf"].map((kind) => (
                    <div key={kind}>
                      <label className={labelClass}>{kind.toUpperCase()}</label>
                      <input
                        type="file"
                        accept={
                          kind === "cover" ? "image/*" : "application/pdf"
                        }
                        onChange={(e) =>
                          setFiles((p) => ({
                            ...p,
                            [kind]: e.target.files?.[0] || null,
                          }))
                        }
                        className="block w-full text-xs text-gray-400 file:mr-2 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                      />
                      <button
                        disabled={!files[kind] || saving}
                        onClick={() => uploadFile(kind, book)}
                        className="mt-2 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs hover:bg-white/15 disabled:opacity-40"
                      >
                        <Upload size={14} /> Upload {kind}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
