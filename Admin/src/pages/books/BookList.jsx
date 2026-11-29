import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Pencil, Plus, Send, Trash2, Undo2 } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import RowActions from "../../components/common/RowActions";
import Badge, { StatusBadge } from "../../components/common/Badge";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import { Select } from "../../components/forms/FormControls";
import BookNav from "./BookNav";

import useResource from "../../hooks/useResource";
import api from "../../services/api";
import { bookService, bookCategoryService } from "../../services/booksService";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";

export const BOOK_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ur", label: "Urdu" },
  { value: "ar", label: "Arabic" },
  { value: "hi", label: "Hindi" },
];

export const getRowId = (row) => row?.id || row?._id;

/**
 * Turns whatever the backend stores into a URL the browser can load.
 *
 * Handles:
 *  - full URLs (https://..., data:, blob:)      -> used as is
 *  - objects like { url: "..." }                -> url is extracted
 *  - relative paths like "uploads/books/a.jpg"  -> prefixed with the BACKEND origin
 *  - Windows paths like "uploads\\books\\a.jpg" -> backslashes fixed
 */
const assetUrl = (value) => {
  if (!value) return null;

  const raw =
    typeof value === "string"
      ? value
      : value.url || value.secure_url || value.path || value.location || null;

  if (!raw) return null;

  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;

  let origin = window.location.origin;

  try {
    origin = new URL(api.defaults.baseURL, window.location.origin).origin;
  } catch {
    // keep frontend origin
  }

  return `${origin}/${raw.replace(/\\/g, "/").replace(/^\/+/, "")}`;
};

// Backend may name these differently; check the common variants.
export const getCoverUrl = (book) =>
  assetUrl(
    book?.coverUrl || book?.coverImage || book?.cover || book?.thumbnail,
  );

export const getPdfUrl = (book) =>
  assetUrl(book?.pdfUrl || book?.pdf || book?.pdfFile);

/**
 * Backend book fields:
 * _id, title, slug, subtitle, author, description, language,
 * category (ObjectId / populated), publisher, publishedYear,
 * totalPages, totalChapters, isFeatured, sortOrder, tags, status
 */
export function BookList() {
  const { items, loading, error, refetch, update, remove, removeMany } =
    useResource(bookService);

  const [language, setLanguage] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    bookCategoryService
      .list()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  // Works whether the backend populates category or sends only its ID.
  const getCategoryName = (row) =>
    typeof row.category === "object"
      ? row.category?.name
      : categories.find((c) => c._id === row.category)?.name;

  // =========================================================
  // FILTER
  // =========================================================

  const rows = useMemo(() => {
    return items.filter((item) => {
      const categoryId = item.category?._id || item.category;

      return (
        (!language || item.language === language) &&
        (!status || item.status === status) &&
        (!category || categoryId === category)
      );
    });
  }, [items, language, status, category]);

  // =========================================================
  // PUBLISH / UNPUBLISH
  // =========================================================

  const changeStatus = async (row, nextStatus) => {
    const rowId = getRowId(row);

    if (!rowId) {
      toast.error("Unable to update book: missing book ID.");
      return;
    }

    setActionLoading(true);

    try {
      await update(rowId, { status: nextStatus });

      toast.success(
        nextStatus === "published"
          ? "Book published successfully."
          : "Book unpublished successfully.",
      );
    } catch (err) {
      toast.error(err?.message || "Unable to update book.");
    } finally {
      setActionLoading(false);
    }
  };

  // =========================================================
  // DELETE SINGLE
  // =========================================================

  const handleDelete = (row) => {
    const rowId = getRowId(row);

    if (!rowId) {
      toast.error("Unable to delete book: missing book ID.");
      return;
    }

    setConfirm({
      title: "Are you sure you want to delete this book?",
      message: `“${row.title}” will be permanently deleted, including its cover and PDF references.`,
      onConfirm: async () => {
        setActionLoading(true);

        try {
          await remove(rowId);
          toast.success("Book deleted successfully.");
        } catch (err) {
          toast.error(err?.message || "Unable to delete book.");
        } finally {
          setActionLoading(false);
          setConfirm(null);
        }
      },
    });
  };

  // =========================================================
  // BULK DELETE
  // =========================================================

  const handleBulkDelete = (selectedIds, clear) => {
    if (!selectedIds?.length) return;

    setConfirm({
      title: "Delete selected books?",
      message: `${selectedIds.length} book(s) will be permanently deleted.`,
      onConfirm: async () => {
        setActionLoading(true);

        try {
          await removeMany(selectedIds);
          clear();
          toast.success(`${selectedIds.length} book(s) deleted successfully.`);
        } catch (err) {
          toast.error(err?.message || "Unable to delete selected books.");
        } finally {
          setActionLoading(false);
          setConfirm(null);
        }
      },
    });
  };

  // =========================================================
  // TABLE COLUMNS
  // =========================================================

  const columns = [
    {
      key: "title",
      header: "Book",
      render: (row) => {
        const cover = getCoverUrl(row);

        return (
          <div className="flex min-w-[12rem] items-center gap-3">
            {cover ? (
              <img
                src={cover}
                alt=""
                className="h-12 w-9 rounded object-cover"
              />
            ) : (
              <div className="grid h-12 w-9 place-items-center rounded bg-slate-100 text-slate-300">
                <FileText size={16} />
              </div>
            )}

            <div>
              <p className="font-medium text-forest-900">{row.title}</p>
              <p className="text-xs text-slate-400">{row.author || "—"}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: "category",
      header: "Category",
      sortable: false,
      render: (row) => (
        <Badge tone="green">{getCategoryName(row) || "Uncategorized"}</Badge>
      ),
    },
    {
      key: "language",
      header: "Language",
      render: (row) =>
        BOOK_LANGUAGES.find((l) => l.value === row.language)?.label ||
        row.language ||
        "—",
    },
    {
      key: "totalPages",
      header: "Pages",
      render: (row) => Number(row.totalPages) || "—",
    },
    {
      key: "totalChapters",
      header: "Chapters",
      render: (row) => Number(row.totalChapters) || "—",
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => formatDate(row.createdAt),
    },
  ];

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <>
      <PageHeader
        title="Books"
        description="Books, PDFs and cover images uploaded once and used by both the website and the mobile application."
        actions={
          <Button as={Link} to="/books/new" icon={Plus}>
            Add book
          </Button>
        }
      />

      <BookNav />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={["title", "author", "slug", "publisher"]}
        searchPlaceholder="Search books or authors…"
        selectable
        onBulkDelete={handleBulkDelete}
        filters={
          <div className="flex gap-2">
            <Select
              aria-label="Filter by category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="All categories"
              options={categories.map((c) => ({
                value: c._id,
                label: c.name,
              }))}
              className="w-40"
            />

            <Select
              aria-label="Filter by language"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              placeholder="All languages"
              options={BOOK_LANGUAGES}
              className="w-36"
            />

            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              placeholder="All statuses"
              options={["draft", "published", "archived"]}
              className="w-36"
            />
          </div>
        }
        emptyTitle="No books found."
        emptyDescription="Add your first book and upload its cover and PDF to publish it to the website and app."
        emptyActionLabel="Add book"
        onEmptyAction={() => navigate("/books/new")}
        mobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-forest-900">{row.title}</p>
              <StatusBadge status={row.status} />
            </div>

            <p className="text-xs text-slate-500">
              {row.author || "—"} · {row.language || "—"} ·{" "}
              {Number(row.totalPages) || 0} pages
            </p>

            <Badge tone="green">
              {getCategoryName(row) || "Uncategorized"}
            </Badge>
          </div>
        )}
        rowActions={(row) => {
          const rowId = getRowId(row);
          const pdfUrl = getPdfUrl(row);

          return (
            <RowActions
              actions={[
                {
                  icon: FileText,
                  label: pdfUrl ? "Open PDF" : "No PDF available",
                  disabled: !pdfUrl || actionLoading,
                  onClick: () => window.open(pdfUrl, "_blank", "noopener"),
                },
                {
                  icon: Pencil,
                  label: "Edit",
                  disabled: !rowId || actionLoading,
                  onClick: () => navigate(`/books/${rowId}`),
                },
                row.status === "published"
                  ? {
                      icon: Undo2,
                      label: "Unpublish",
                      disabled: !rowId || actionLoading,
                      onClick: () => changeStatus(row, "draft"),
                    }
                  : {
                      icon: Send,
                      label: "Publish",
                      disabled: !rowId || actionLoading,
                      onClick: () => changeStatus(row, "published"),
                    },
                {
                  icon: Trash2,
                  label: "Delete",
                  tone: "danger",
                  disabled: !rowId || actionLoading,
                  onClick: () => handleDelete(row),
                },
              ]}
            />
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        message={confirm?.message}
        onConfirm={confirm?.onConfirm}
      />
    </>
  );
}

export default BookList;
