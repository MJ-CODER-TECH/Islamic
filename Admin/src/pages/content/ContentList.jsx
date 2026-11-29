
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, Pencil, Plus, Send, Trash2, Undo2 } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import RowActions from "../../components/common/RowActions";
import Badge, { ChannelBadges, StatusBadge } from "../../components/common/Badge";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import Modal from "../../components/modals/Modal";
import { Select } from "../../components/forms/FormControls";
import useResource from "../../hooks/useResource";
import contentService from "../../services/contentService";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { CONTENT_CATEGORIES } from "../../utils/constants";

export function ContentList() {
  const {
    items,
    loading,
    error,
    refetch,
    update,
    remove,
    removeMany,
  } = useResource(contentService);

  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [preview, setPreview] = useState(null);

  const toast = useToast();
  const navigate = useNavigate();

  /**
   * Backend MongoDB records use `_id`.
   * Mock/frontend records may use `id`.
   * Support both so the CMS works in both modes.
   */
  const getRowId = (row) => row?.id || row?._id;

  const rows = items.filter(
    (i) =>
      (!category || i.category === category) &&
      (!status || i.status === status)
  );

  const columns = [
    {
      key: "title",
      header: "Title",
      render: (r) => (
        <div className="min-w-[12rem]">
          <p className="font-medium text-forest-900">{r.title}</p>

          {r.arabicTitle && (
            <p dir="rtl" className="text-xs text-slate-400">
              {r.arabicTitle}
            </p>
          )}
        </div>
      ),
    },

    {
      key: "category",
      header: "Category",
      render: (r) => (
        <Badge tone="green">
          {r.category}
        </Badge>
      ),
    },

    {
      key: "author",
      header: "Author",
    },

    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge status={r.status} />
      ),
    },

    {
      key: "channels",
      header: "Published to",
      sortable: false,
      render: (r) => (
        <ChannelBadges channels={r.channels || []} />
      ),
    },

    {
      key: "featured",
      header: "Featured",
      render: (r) => (r.featured ? "Yes" : "No"),
    },

    {
      key: "publishDate",
      header: "Publish date",
      render: (r) =>
        formatDate(r.publishDate || r.publishedAt),
    },
  ];

  return (
    <>
      <PageHeader
        title="Islamic Content"
        description="Educational articles managed once here and delivered to both the website and the mobile application."
        actions={
          <Button
            as={Link}
            to="/content/new"
            icon={Plus}
          >
            Add content
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={[
          "title",
          "arabicTitle",
          "author",
          "category",
        ]}
        searchPlaceholder="Search content…"
        selectable

        onBulkDelete={(ids, clear) =>
          setConfirm({
            title: "Delete selected content?",
            message: `${ids.length} content record(s) will be permanently deleted.`,

            onConfirm: async () => {
              try {
                await removeMany(ids);
                clear();
                toast.success("Content deleted.");
              } catch (e) {
                toast.error(e.message || "Unable to delete content.");
              }
            },
          })
        }

        filters={
          <div className="flex gap-2">
            <Select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="All categories"
              options={CONTENT_CATEGORIES}
              className="w-40"
            />

            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="All statuses"
              options={[
                "draft",
                "published",
                "archived",
              ]}
              className="w-36"
            />
          </div>
        }

        emptyTitle="No Islamic content found."
        emptyDescription="Create your first article to publish it across the website and app."
        emptyActionLabel="Add content"
        onEmptyAction={() => navigate("/content/new")}

        mobileCard={(r) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-forest-900">
                {r.title}
              </p>

              <StatusBadge status={r.status} />
            </div>

            <p className="text-xs text-slate-500">
              {r.category} · {r.author || "—"} ·{" "}
              {formatDate(r.publishDate || r.publishedAt)}
            </p>

            <ChannelBadges channels={r.channels || []} />
          </div>
        )}

        rowActions={(row) => {
          const rowId = getRowId(row);

          return (
            <RowActions
              actions={[
                {
                  icon: Eye,
                  label: "Preview",
                  onClick: () => setPreview(row),
                },

                {
                  icon: Pencil,
                  label: "Edit",
                  onClick: () => {
                    if (!rowId) {
                      toast.error("Content ID is missing.");
                      return;
                    }

                    navigate(`/content/${rowId}`);
                  },
                },

                row.status === "published"
                  ? {
                      icon: Undo2,
                      label: "Unpublish",
                      onClick: async () => {
                        try {
                          await update(rowId, {
                            status: "draft",
                          });

                          toast.success(
                            "Content unpublished."
                          );
                        } catch (e) {
                          toast.error(
                            e.message ||
                              "Unable to unpublish content."
                          );
                        }
                      },
                    }
                  : {
                      icon: Send,
                      label: "Publish",
                      onClick: async () => {
                        try {
                          await update(rowId, {
                            status: "published",
                            publishDate:
                              new Date().toISOString(),
                          });

                          toast.success(
                            "Content published to the selected channels."
                          );
                        } catch (e) {
                          toast.error(
                            e.message ||
                              "Unable to publish content."
                          );
                        }
                      },
                    },

                {
                  icon: Trash2,
                  label: "Delete",
                  tone: "danger",

                  onClick: () =>
                    setConfirm({
                      title: "Delete this content?",
                      message: `“${row.title}” will be permanently deleted from the CMS.`,

                      onConfirm: async () => {
                        try {
                          await remove(rowId);
                          toast.success(
                            "Content deleted."
                          );
                        } catch (e) {
                          toast.error(
                            e.message ||
                              "Unable to delete content."
                          );
                        }
                      },
                    }),
                },
              ]}
            />
          );
        }}
      />

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Content preview"
        size="lg"
      >
        {preview && (
          <article className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={preview.status} />

              <Badge tone="green">
                {preview.category}
              </Badge>

              <ChannelBadges
                channels={preview.channels || []}
              />
            </div>

            <h2 className="text-xl font-semibold text-forest-900">
              {preview.title}
            </h2>

            {preview.arabicTitle && (
              <p
                dir="rtl"
                className="text-lg text-forest-900"
              >
                {preview.arabicTitle}
              </p>
            )}

            <p className="text-sm text-slate-600">
              {preview.description ||
                preview.shortDescription ||
                "No description yet."}
            </p>

            <div
              className="rte-content text-sm text-slate-700"
              dangerouslySetInnerHTML={{
                __html:
                  preview.englishContent ||
                  preview.content ||
                  "<p>No body content yet.</p>",
              }}
            />
          </article>
        )}
      </Modal>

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

export default ContentList;
