import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Pencil,
  Play,
  Plus,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";

import DataTable from "../../components/tables/DataTable";

import Button from "../../components/common/Button";

import RowActions from "../../components/common/RowActions";

import Badge, {
  ChannelBadges,
  StatusBadge,
} from "../../components/common/Badge";

import ConfirmDialog from "../../components/modals/ConfirmDialog";

import Modal from "../../components/modals/Modal";

import AudioPlayer from "../../components/lectures/AudioPlayer";

import { Select } from "../../components/forms/FormControls";

import useResource from "../../hooks/useResource";

import lectureService from "../../services/lectureService";

import { useToast } from "../../context/ToastContext";

import {
  formatDate,
  formatDuration,
} from "../../utils/format";

import { LANGUAGES } from "../../utils/constants";

/**
 * Backend lecture ID is `_id`.
 *
 * Keep `id` as a fallback because mock data / older frontend
 * data may still use `id`.
 */
const getRowId = (row) => {
  return row?.id || row?._id;
};

/**
 * Backend lecture fields:
 *
 * _id
 * title
 * slug
 * speaker
 * description
 * category
 * language
 * audioUrl
 * duration
 * tags
 * status
 * featured
 * publishedAt
 * thumbnail
 */
export function LectureList() {
  const {
    items,
    loading,
    error,
    refetch,
    update,
    remove,
    removeMany,
  } = useResource(lectureService);

  const [language, setLanguage] =
    useState("");

  const [status, setStatus] =
    useState("");

  const [confirm, setConfirm] =
    useState(null);

  const [playing, setPlaying] =
    useState(null);

  const [actionLoading, setActionLoading] =
    useState(false);

  const toast = useToast();

  const navigate = useNavigate();

  // =========================================================
  // FILTER
  // =========================================================

  const rows = useMemo(() => {
    return items.filter((item) => {
      const languageMatch =
        !language ||
        item.language === language;

      const statusMatch =
        !status ||
        item.status === status;

      return (
        languageMatch &&
        statusMatch
      );
    });
  }, [items, language, status]);

  // =========================================================
  // PUBLISH
  // =========================================================

  const handlePublish = async (row) => {
    const rowId = getRowId(row);

    if (!rowId) {
      toast.error(
        "Unable to publish lecture: missing lecture ID."
      );

      return;
    }

    setActionLoading(true);

    try {
      await update(rowId, {
        status: "published",

        publishedAt:
          row.publishedAt ||
          new Date().toISOString(),
      });

      toast.success(
        "Lecture published successfully."
      );
    } catch (error) {
      toast.error(
        error?.message ||
          "Unable to publish lecture."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // =========================================================
  // UNPUBLISH
  // =========================================================

  const handleUnpublish = async (
    row
  ) => {
    const rowId = getRowId(row);

    if (!rowId) {
      toast.error(
        "Unable to unpublish lecture: missing lecture ID."
      );

      return;
    }

    setActionLoading(true);

    try {
      await update(rowId, {
        status: "draft",
      });

      toast.success(
        "Lecture unpublished successfully."
      );
    } catch (error) {
      toast.error(
        error?.message ||
          "Unable to unpublish lecture."
      );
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
      toast.error(
        "Unable to delete lecture: missing lecture ID."
      );

      return;
    }

    setConfirm({
      title:
        "Are you sure you want to delete this lecture?",

      message: `“${row.title}” will be permanently deleted, including its stored audio reference.`,

      onConfirm: async () => {
        setActionLoading(true);

        try {
          await remove(rowId);

          toast.success(
            "Lecture deleted successfully."
          );
        } catch (error) {
          toast.error(
            error?.message ||
              "Unable to delete lecture."
          );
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

  const handleBulkDelete = (
    selectedIds,
    clear
  ) => {
    if (!selectedIds?.length) {
      return;
    }

    setConfirm({
      title:
        "Delete selected lectures?",

      message: `${selectedIds.length} lecture(s) will be permanently deleted.`,

      onConfirm: async () => {
        setActionLoading(true);

        try {
          /**
           * DataTable gives us the row IDs.
           *
           * Our useResource/service accepts the backend
           * MongoDB `_id` values.
           */
          await removeMany(
            selectedIds
          );

          clear();

          toast.success(
            `${selectedIds.length} lecture(s) deleted successfully.`
          );
        } catch (error) {
          toast.error(
            error?.message ||
              "Unable to delete selected lectures."
          );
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

      header: "Lecture",

      render: (row) => (
        <div className="min-w-[12rem]">
          <p className="font-medium text-forest-900">
            {row.title}
          </p>

          <p className="text-xs text-slate-400">
            {row.speaker || "—"}
          </p>
        </div>
      ),
    },

    {
      key: "category",

      header: "Category",

      render: (row) => (
        <Badge tone="green">
          {row.category || "General"}
        </Badge>
      ),
    },

    {
      key: "language",

      header: "Language",

      render: (row) =>
        row.language || "—",
    },

    {
      key: "duration",

      header: "Duration",

      render: (row) =>
        formatDuration(
          Number(row.duration) || 0
        ),
    },

    {
      key: "status",

      header: "Status",

      render: (row) => (
        <StatusBadge
          status={row.status}
        />
      ),
    },

    {
      key: "channels",

      header: "Published to",

      sortable: false,

      render: (row) => (
        <ChannelBadges
          channels={
            Array.isArray(
              row.channels
            )
              ? row.channels
              : []
          }
        />
      ),
    },

    {
      key: "publishedAt",

      header: "Publish date",

      render: (row) =>
        formatDate(
          row.publishedAt
        ),
    },
  ];

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <>
      <PageHeader
        title="Lectures"
        description="Audio lectures published once and streamed by both the website and the mobile application."
        actions={
          <Button
            as={Link}
            to="/lectures/new"
            icon={Plus}
          >
            Add lecture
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
          "speaker",
          "category",
        ]}
        searchPlaceholder="Search lectures or speakers…"
        selectable
        onBulkDelete={
          handleBulkDelete
        }
        filters={
          <div className="flex gap-2">
            {/* Language */}

            <Select
              aria-label="Filter by language"
              value={language}
              onChange={(event) =>
                setLanguage(
                  event.target.value
                )
              }
              placeholder="All languages"
              options={LANGUAGES}
              className="w-36"
            />

            {/* Status */}

            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value
                )
              }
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
        emptyTitle="No lectures found."
        emptyDescription="Upload your first lecture audio to publish it to the website and app."
        emptyActionLabel="Add Lecture"
        onEmptyAction={() =>
          navigate("/lectures/new")
        }
        mobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-forest-900">
                {row.title}
              </p>

              <StatusBadge
                status={row.status}
              />
            </div>

            <p className="text-xs text-slate-500">
              {row.speaker || "—"} ·{" "}
              {row.language || "—"} ·{" "}
              {formatDuration(
                Number(row.duration) ||
                  0
              )}
            </p>

            <ChannelBadges
              channels={
                Array.isArray(
                  row.channels
                )
                  ? row.channels
                  : []
              }
            />
          </div>
        )}
        rowActions={(row) => {
          const rowId =
            getRowId(row);

          const hasAudio =
            Boolean(row.audioUrl);

          return (
            <RowActions
              actions={[
                // -------------------------------------------
                // AUDIO PREVIEW
                // -------------------------------------------

                {
                  icon: Play,

                  label: hasAudio
                    ? "Preview audio"
                    : "No audio available",

                  disabled:
                    !hasAudio ||
                    actionLoading,

                  onClick: () => {
                    if (!hasAudio) {
                      toast.error(
                        "This lecture has no audio URL."
                      );

                      return;
                    }

                    setPlaying(row);
                  },
                },

                // -------------------------------------------
                // EDIT
                // -------------------------------------------

                {
                  icon: Pencil,

                  label: "Edit",

                  disabled:
                    !rowId ||
                    actionLoading,

                  onClick: () => {
                    if (!rowId) {
                      toast.error(
                        "Unable to edit lecture: missing lecture ID."
                      );

                      return;
                    }

                    navigate(
                      `/lectures/${rowId}`
                    );
                  },
                },

                // -------------------------------------------
                // PUBLISH / UNPUBLISH
                // -------------------------------------------

                row.status ===
                "published"
                  ? {
                      icon: Undo2,

                      label:
                        "Unpublish",

                      disabled:
                        !rowId ||
                        actionLoading,

                      onClick: () =>
                        handleUnpublish(
                          row
                        ),
                    }
                  : {
                      icon: Send,

                      label: "Publish",

                      disabled:
                        !rowId ||
                        actionLoading,

                      onClick: () =>
                        handlePublish(
                          row
                        ),
                    },

                // -------------------------------------------
                // DELETE
                // -------------------------------------------

                {
                  icon: Trash2,

                  label: "Delete",

                  tone: "danger",

                  disabled:
                    !rowId ||
                    actionLoading,

                  onClick: () =>
                    handleDelete(
                      row
                    ),
                },
              ]}
            />
          );
        }}
      />

      {/* =====================================================
          AUDIO PREVIEW MODAL
      ====================================================== */}

      <Modal
        open={Boolean(playing)}
        onClose={() =>
          setPlaying(null)
        }
        title="Audio preview"
        size="md"
      >
        {playing && (
          <div className="space-y-4">
            {/* Lecture information */}

            <div>
              <p className="font-medium text-forest-900">
                {playing.title}
              </p>

              <p className="text-xs text-slate-500">
                {playing.speaker ||
                  "—"}
              </p>
            </div>

            {/* Audio player */}

            {playing.audioUrl ? (
              <AudioPlayer
                src={
                  playing.audioUrl
                }
                title={
                  playing.title ||
                  "Lecture audio"
                }
                fallbackDuration={
                  Number(
                    playing.duration
                  ) || 0
                }
              />
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                No audio file is attached
                to this lecture.
              </div>
            )}

            {/* Audio URL */}

            {playing.audioUrl && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-500">
                  Audio URL
                </p>

                <p className="mt-1 break-all text-xs text-slate-600">
                  {
                    playing.audioUrl
                  }
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* =====================================================
          CONFIRM DELETE MODAL
      ====================================================== */}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() =>
          setConfirm(null)
        }
        title={confirm?.title}
        message={confirm?.message}
        onConfirm={
          confirm?.onConfirm
        }
      />
    </>
  );
}

export default LectureList;
