import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Archive, Eye, Pencil, Plus, Send, Trash2, Undo2 } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import RowActions from "../../components/common/RowActions";
import Badge, { StatusBadge } from "../../components/common/Badge";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import Modal from "../../components/modals/Modal";
import Tabs from "../../components/common/Tabs";

import useResource from "../../hooks/useResource";
import newsService from "../../services/newsService";

import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";

/*
|--------------------------------------------------------------------------
| Tabs
|--------------------------------------------------------------------------
*/

const TABS = [
  {
    value: "all",
    label: "All",
  },
  {
    value: "published",
    label: "Published",
  },
  {
    value: "scheduled",
    label: "Scheduled",
  },
  {
    value: "draft",
    label: "Drafts",
  },
  {
    value: "archived",
    label: "Archived",
  },
];

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/*
 * MongoDB ID / frontend ID
 */
const getId = (item) => {
  return item?.id || item?._id || null;
};

/*
 * Backend:
 * publishedAt
 */
const getPublishDate = (item) => {
  return item?.publishedAt || null;
};

/*
 * Backend:
 * excerpt
 */
const getExcerpt = (item) => {
  return item?.excerpt || "";
};

/*
 * Backend:
 * content
 */
const getContent = (item) => {
  return item?.content || "";
};

/*
 * Backend:
 * featuredImage
 */
const getFeaturedImage = (item) => {
  return item?.featuredImage || null;
};

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

export function NewsList() {
  const { items, loading, error, refetch, remove } = useResource(newsService);

  const [tab, setTab] = useState("all");

  const [confirm, setConfirm] = useState(null);

  const [preview, setPreview] = useState(null);

  const [actionLoading, setActionLoading] = useState(null);

  const toast = useToast();

  const navigate = useNavigate();

  /*
  |--------------------------------------------------------------------------
  | Normalize backend records
  |--------------------------------------------------------------------------
  */

  const normalizedItems = useMemo(
    () =>
      (items || []).map((item) => ({
        ...item,

        /*
         * Always expose frontend id.
         */
        id: getId(item),

        /*
         * Backend field.
         */
        excerpt: getExcerpt(item),

        /*
         * Backend field.
         */
        content: getContent(item),

        /*
         * Backend field.
         */
        publishedAt: getPublishDate(item),

        /*
         * Backend field.
         */
        featuredImage: getFeaturedImage(item),
      })),
    [items],
  );

  /*
  |--------------------------------------------------------------------------
  | Filter by status
  |--------------------------------------------------------------------------
  */

  const rows =
    tab === "all"
      ? normalizedItems
      : normalizedItems.filter((item) => item.status === tab);

  /*
  |--------------------------------------------------------------------------
  | Refresh
  |--------------------------------------------------------------------------
  */

  const refreshAfterAction = async () => {
    await refetch();
  };

  /*
  |--------------------------------------------------------------------------
  | Publish
  |--------------------------------------------------------------------------
  */

  const handlePublish = async (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Article ID is missing.");
      return;
    }

    try {
      setActionLoading(`publish-${id}`);

      await newsService.publish(id);

      await refreshAfterAction();

      toast.success("Article published successfully.");
    } catch (err) {
      toast.error(err?.message || "Unable to publish article.");
    } finally {
      setActionLoading(null);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Unpublish
  |--------------------------------------------------------------------------
  */

  const handleUnpublish = async (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Article ID is missing.");
      return;
    }

    try {
      setActionLoading(`unpublish-${id}`);

      await newsService.unpublish(id);

      await refreshAfterAction();

      toast.success("Article unpublished successfully.");
    } catch (err) {
      toast.error(err?.message || "Unable to unpublish article.");
    } finally {
      setActionLoading(null);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Archive
  |--------------------------------------------------------------------------
  */

  const handleArchive = async (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Article ID is missing.");
      return;
    }

    try {
      setActionLoading(`archive-${id}`);

      await newsService.archive(id);

      await refreshAfterAction();

      toast.success("Article archived successfully.");
    } catch (err) {
      toast.error(err?.message || "Unable to archive article.");
    } finally {
      setActionLoading(null);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Delete
  |--------------------------------------------------------------------------
  */

  const handleDelete = (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Article ID is missing.");
      return;
    }

    setConfirm({
      title: "Delete this article?",

      message: `“${
        row.title || "Untitled article"
      }” will be permanently deleted.`,

      onConfirm: async () => {
        try {
          setActionLoading(`delete-${id}`);

          await remove(id);

          setPreview((current) => (getId(current) === id ? null : current));

          toast.success("Article deleted successfully.");
        } catch (err) {
          toast.error(err?.message || "Unable to delete article.");
        } finally {
          setActionLoading(null);

          setConfirm(null);
        }
      },
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Bulk delete
  |--------------------------------------------------------------------------
  |
  | Backend has no /bulk-delete endpoint.
  | Delete selected MongoDB IDs individually.
  |
  */

  const handleBulkDelete = (ids, clear) => {
    if (!ids?.length) {
      return;
    }

    setConfirm({
      title: "Delete selected articles?",

      message: `${ids.length} article(s) will be permanently deleted.`,

      onConfirm: async () => {
        try {
          setActionLoading("bulk-delete");

          await Promise.all(ids.map((id) => remove(id)));

          clear();

          toast.success(`${ids.length} article(s) deleted successfully.`);
        } catch (err) {
          toast.error(err?.message || "Unable to delete selected articles.");
        } finally {
          setActionLoading(null);

          setConfirm(null);
        }
      },
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Columns
  |--------------------------------------------------------------------------
  */

  const columns = [
    {
      key: "title",

      header: "Article",

      render: (row) => (
        <div className="min-w-[13rem]">
          <p className="font-medium text-forest-900">
            {row.title || "Untitled article"}
          </p>

          <p className="line-clamp-1 text-xs text-slate-400">
            {row.excerpt || "No excerpt"}
          </p>
        </div>
      ),
    },

    {
      key: "category",

      header: "Category",

      render: (row) => <Badge tone="green">{row.category || "General"}</Badge>,
    },

    {
      key: "author",

      header: "Author",

      render: (row) => row.author || "—",
    },

    {
      key: "status",

      header: "Status",

      render: (row) => <StatusBadge status={row.status} />,
    },

    {
      key: "publishedAt",

      header: "Publish date",

      render: (row) => formatDate(row.publishedAt),
    },
  ];

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <PageHeader
        title="News & Updates"
        description="Editorial news articles delivered to the website and mobile app from a single backend record."
        actions={
          <Button as={Link} to="/news/new" icon={Plus}>
            Add news
          </Button>
        }
      />

      {/* =====================================================
          TABS
      ====================================================== */}

      <Tabs
        className="mb-4"
        tabs={TABS.map((item) => ({
          ...item,

          count:
            item.value === "all"
              ? normalizedItems.length
              : normalizedItems.filter((row) => row.status === item.value)
                  .length,
        }))}
        value={tab}
        onChange={setTab}
      />

      {/* =====================================================
          TABLE
      ====================================================== */}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={["title", "excerpt", "author", "category"]}
        searchPlaceholder="Search news…"
        selectable
        onBulkDelete={handleBulkDelete}
        emptyTitle="No news articles found."
        emptyDescription="Publish your first article to keep the website and app up to date."
        emptyActionLabel="Add news"
        onEmptyAction={() => navigate("/news/new")}
        mobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-forest-900">
                {row.title || "Untitled article"}
              </p>

              <StatusBadge status={row.status} />
            </div>

            <p className="text-xs text-slate-500">
              {row.category || "General"} · {formatDate(row.publishedAt)}
            </p>

            {row.excerpt && (
              <p className="line-clamp-2 text-xs text-slate-500">
                {row.excerpt}
              </p>
            )}
          </div>
        )}
        rowActions={(row) => {
          const id = getId(row);

          const published = row.status === "published";

          const archived = row.status === "archived";

          return (
            <RowActions
              actions={[
                /*
                 * PREVIEW
                 */

                {
                  icon: Eye,

                  label: "Preview",

                  disabled: !id,

                  onClick: () => setPreview(row),
                },

                /*
                 * EDIT
                 */

                {
                  icon: Pencil,

                  label: "Edit",

                  disabled: !id,

                  onClick: () => navigate(`/news/${id}`),
                },

                /*
                 * PUBLISH
                 */

                {
                  icon: Send,

                  label: "Publish",

                  disabled:
                    !id || published || archived || actionLoading !== null,

                  loading: actionLoading === `publish-${id}`,

                  onClick: () => handlePublish(row),
                },

                /*
                 * UNPUBLISH
                 */

                {
                  icon: Undo2,

                  label: "Unpublish",

                  disabled: !id || !published || actionLoading !== null,

                  loading: actionLoading === `unpublish-${id}`,

                  onClick: () => handleUnpublish(row),
                },

                /*
                 * ARCHIVE
                 */

                {
                  icon: Archive,

                  label: "Archive",

                  disabled: !id || archived || actionLoading !== null,

                  loading: actionLoading === `archive-${id}`,

                  onClick: () => handleArchive(row),
                },

                /*
                 * DELETE
                 */

                {
                  icon: Trash2,

                  label: "Delete",

                  tone: "danger",

                  disabled: !id || actionLoading !== null,

                  loading: actionLoading === `delete-${id}`,

                  onClick: () => handleDelete(row),
                },
              ]}
            />
          );
        }}
      />

      {/* =====================================================
          PREVIEW
      ====================================================== */}

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Article preview"
        size="lg"
      >
        {preview && (
          <article className="space-y-4">
            {/* Status */}

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={preview.status} />

              {preview.featured && <Badge tone="gold">Featured</Badge>}
            </div>

            {/* Cover image */}

            {preview.featuredImage && (
              <div className="overflow-hidden rounded-xl bg-slate-100">
                <img
                  src={preview.featuredImage}
                  alt={preview.title || "News article"}
                  className="max-h-[360px] w-full object-cover"
                />
              </div>
            )}

            {/* Title */}

            <h2 className="text-2xl font-semibold text-forest-900">
              {preview.title || "Untitled article"}
            </h2>

            {/* Author / date */}

            <p className="text-sm text-slate-500">
              {preview.author || "Unknown author"} ·{" "}
              {formatDate(preview.publishedAt)}
            </p>

            {/* Excerpt */}

            {preview.excerpt && (
              <p className="text-sm leading-6 text-slate-600">
                {preview.excerpt}
              </p>
            )}

            {/* Body */}

            <div
              className="rte-content text-sm leading-7 text-slate-700"
              dangerouslySetInnerHTML={{
                __html:
                  preview.content || "<p>No article content available.</p>",
              }}
            />
          </article>
        )}
      </Modal>

      {/* =====================================================
          CONFIRM DELETE
      ====================================================== */}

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

export default NewsList;
