import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Grid3X3,
  Images,
  List,
  Music2,
  Pencil,
  Play,
  Plus,
  Send,
  Trash2,
  Undo2,
  Video,
  X,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import Badge, { StatusBadge } from "../../components/common/Badge";
import RowActions from "../../components/common/RowActions";
import DataTable from "../../components/tables/DataTable";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import FileUpload from "../../components/upload/FileUpload";
import AudioPlayer from "../../components/lectures/AudioPlayer";
import { EmptyState, LoadingState } from "../../components/common/States";

import {
  Input,
  Textarea,
  Select,
  TagInput,
  FormGrid,
} from "../../components/forms/FormControls";

import useResource from "../../hooks/useResource";
import mediaService from "../../services/mediaService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";

import { formatBytes, formatDate } from "../../utils/format";

/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const FRONTEND_TYPES = {
  PHOTO: "photo",
  VIDEO: "video",
  AUDIO: "audio",
};

const BACKEND_TYPES = {
  IMAGE: "image",
  VIDEO: "video",
  AUDIO: "audio",
};

const empty = {
  title: "",
  description: "",
  type: "audio",
  category: "General",
  tags: [],
  status: "draft",
  url: null,
  size: 0,
  publishedAt: "",
  file: null,
};

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/**
 * Backend:
 * image / video / audio
 *
 * Frontend:
 * photo / video / audio
 */
const normalizeType = (type) => {
  if (type === BACKEND_TYPES.IMAGE) {
    return FRONTEND_TYPES.PHOTO;
  }

  return type || FRONTEND_TYPES.PHOTO;
};

/**
 * Convert frontend type to backend type.
 */
const toBackendType = (type) => {
  if (type === FRONTEND_TYPES.PHOTO) {
    return BACKEND_TYPES.IMAGE;
  }

  return type;
};

/**
 * MongoDB backend uses `_id`.
 *
 * Mock data may still use `id`.
 */
const getRowId = (row) => {
  return row?.id || row?._id || null;
};

/**
 * Get stored media URL.
 *
 * Audio may come from `audioUrl` in some older
 * records, while generic Media uses `url`.
 */
const getMediaUrl = (row) => {
  return row?.url || row?.audioUrl || null;
};

/**
 * Normalize backend response.
 */
const unwrapData = (response) => {
  return response?.data ?? response;
};

/**
 * Display-friendly type.
 */
const getTypeLabel = (type) => {
  const normalized = normalizeType(type);

  if (normalized === "photo") {
    return "Photo";
  }

  if (normalized === "video") {
    return "Video";
  }

  if (normalized === "audio") {
    return "Audio";
  }

  return normalized || "Media";
};

/*
|--------------------------------------------------------------------------
| Type Icon
|--------------------------------------------------------------------------
*/

const getTypeIcon = (type) => {
  const normalized = normalizeType(type);

  if (normalized === FRONTEND_TYPES.AUDIO) {
    return Music2;
  }

  if (normalized === FRONTEND_TYPES.VIDEO) {
    return Video;
  }

  return Images;
};

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

export function MediaLibrary() {
  const { type: routeType } = useParams();

  /*
   * Route examples:
   *
   * /media/photos
   * /media/videos
   * /media/audio
   */
  const routeTypeMap = {
    photos: FRONTEND_TYPES.PHOTO,
    images: FRONTEND_TYPES.PHOTO,
    videos: FRONTEND_TYPES.VIDEO,
    audio: FRONTEND_TYPES.AUDIO,
  };

  const fixedType = routeTypeMap[routeType] || null;

  /*
   * Backend-connected resource.
   */
  const { items, loading, error, refetch, create, update, remove, removeMany } =
    useResource(mediaService);

  const toast = useToast();

  /*
   * UI state.
   */
  const [activeTab, setActiveTab] = useState(fixedType || FRONTEND_TYPES.PHOTO);

  const [view, setView] = useState("grid");

  const [modal, setModal] = useState(null);

  const [previewItem, setPreviewItem] = useState(null);

  const [confirm, setConfirm] = useState(null);

  const [uploading, setUploading] = useState(false);

  const [uploadProgress, setUploadProgress] = useState(0);

  /*
   * Local audio preview URL.
   *
   * Important:
   * We create it once when a File changes
   * and revoke it when the File changes/unmounts.
   *
   * This avoids the object URL memory leak.
   */
  const [localAudioPreviewUrl, setLocalAudioPreviewUrl] = useState(null);

  /*
   * Form.
   */
  const form = useForm(empty);

  /*
  |--------------------------------------------------------------------------
  | Normalize rows
  |--------------------------------------------------------------------------
  */

  const normalizedItems = useMemo(() => {
    return (items || []).map((item) => ({
      ...item,

      /*
       * Keep original backend type available
       * while exposing frontend-friendly type.
       */
      backendType: item.type,

      type: normalizeType(item.type),

      id: item.id || item._id,

      url: item.url || item.audioUrl || null,

      tags: Array.isArray(item.tags) ? item.tags : [],
    }));
  }, [items]);

  /*
  |--------------------------------------------------------------------------
  | Counts
  |--------------------------------------------------------------------------
  */

  const photoCount = normalizedItems.filter(
    (item) => item.type === FRONTEND_TYPES.PHOTO,
  ).length;

  const videoCount = normalizedItems.filter(
    (item) => item.type === FRONTEND_TYPES.VIDEO,
  ).length;

  const audioCount = normalizedItems.filter(
    (item) => item.type === FRONTEND_TYPES.AUDIO,
  ).length;

  /*
  |--------------------------------------------------------------------------
  | Filter
  |--------------------------------------------------------------------------
  */

  const rows = useMemo(() => {
    if (fixedType) {
      return normalizedItems.filter((item) => item.type === fixedType);
    }

    if (activeTab === "all") {
      return normalizedItems;
    }

    return normalizedItems.filter((item) => item.type === activeTab);
  }, [normalizedItems, activeTab, fixedType]);

  /*
  |--------------------------------------------------------------------------
  | Local audio object URL
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const file = form.values?.file;

    if (!(file instanceof File)) {
      setLocalAudioPreviewUrl(null);

      return undefined;
    }

    /*
     * Only create an object URL for
     * an audio file.
     */
    if (!String(file.type || "").startsWith("audio/")) {
      setLocalAudioPreviewUrl(null);

      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);

    setLocalAudioPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [form.values?.file]);

  /*
  |--------------------------------------------------------------------------
  | Open create modal
  |--------------------------------------------------------------------------
  */

  const openCreateModal = () => {
    form.reset({
      ...empty,

      type: fixedType || activeTab === "all" ? FRONTEND_TYPES.AUDIO : activeTab,

      tags: [],
      file: null,
    });

    setUploadProgress(0);

    setModal({
      mode: "create",
      id: null,
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Open edit modal
  |--------------------------------------------------------------------------
  */

  const openEditModal = (row) => {
    const id = getRowId(row);

    if (!id) {
      toast.error("Media ID is missing.");

      return;
    }

    form.reset({
      ...empty,

      ...row,

      id,

      type: normalizeType(row.type),

      url: getMediaUrl(row),

      file: null,

      size: Number(row.size) || 0,

      tags: Array.isArray(row.tags) ? row.tags : [],

      publishedAt: row.publishedAt || "",
    });

    setUploadProgress(0);

    setModal({
      mode: "edit",
      id,
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Close modal
  |--------------------------------------------------------------------------
  */

  const closeModal = () => {
    if (uploading) {
      return;
    }

    setModal(null);

    setUploadProgress(0);

    form.reset({
      ...empty,
    });
  };

  /*
  |--------------------------------------------------------------------------
  | File selected
  |--------------------------------------------------------------------------
  */

  const handleFileChange = (files) => {
    const file = Array.isArray(files) ? files[0] : files;

    if (!file) {
      form.setValues((current) => ({
        ...current,
        file: null,
      }));

      return;
    }

    if (!(file instanceof File)) {
      toast.error("Invalid file selected.");

      return;
    }

    form.setValues((current) => ({
      ...current,
      file,
      size: file.size,
    }));
  };

  /*
  |--------------------------------------------------------------------------
  | Save
  |--------------------------------------------------------------------------
  */

  const handleSave = form.handleSubmit(async (values) => {
    setUploading(true);
    setUploadProgress(0);

    try {
      let storedFile = null;

      /*
       * Upload physical file first.
       */
      if (values.file instanceof File) {
        const backendType = toBackendType(values.type);

        storedFile = await mediaService.uploadFile(
          values.file,
          backendType,
          setUploadProgress,
        );
      }

      const uploaded = unwrapData(storedFile);

      /*
       * Existing URL remains if the
       * user edits metadata without
       * selecting a replacement file.
       */
      const fileUrl = uploaded?.url || values.url || null;

      const fileSize = uploaded?.size || values.size || 0;

      /*
       * Backend expects:
       *
       * image | video | audio
       */
      const backendType = toBackendType(values.type);

      const payload = {
        title: values.title,

        description: values.description || "",

        type: backendType,

        category: values.category || "General",

        tags: Array.isArray(values.tags) ? values.tags : [],

        status: values.status || "draft",

        url: fileUrl,

        size: fileSize,

        publishedAt: values.publishedAt || undefined,
      };

      /*
       * CREATE
       */
      if (modal?.mode === "create") {
        await create(payload);

        toast.success("Media uploaded successfully.");
      } else {

      /*
       * UPDATE
       */
        const id = modal?.id;

        if (!id) {
          throw new Error("Media ID is missing.");
        }

        await update(id, payload);

        toast.success("Media updated successfully.");
      }

      closeModal();
    } catch (error) {
      toast.error(error?.message || "Unable to save media.");
    } finally {
      setUploading(false);
    }
  });

  /*
  |--------------------------------------------------------------------------
  | Publish
  |--------------------------------------------------------------------------
  */

  const handlePublish = async (row) => {
    const id = getRowId(row);

    if (!id) {
      toast.error("Media ID is missing.");

      return;
    }

    try {
      await update(id, {
        status: "published",

        publishedAt: row.publishedAt || new Date().toISOString(),
      });

      toast.success("Media published successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to publish media.");
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Unpublish
  |--------------------------------------------------------------------------
  */

  const handleUnpublish = async (row) => {
    const id = getRowId(row);

    if (!id) {
      toast.error("Media ID is missing.");

      return;
    }

    try {
      await update(id, {
        status: "draft",
      });

      toast.success("Media unpublished successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to unpublish media.");
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Delete
  |--------------------------------------------------------------------------
  */

  const handleDelete = (row) => {
    const id = getRowId(row);

    if (!id) {
      toast.error("Media ID is missing.");

      return;
    }

    setConfirm({
      title: "Delete media?",

      message: `“${row.title}” will be permanently deleted from the media library.`,

      onConfirm: async () => {
        try {
          await remove(id);

          if (getRowId(previewItem) === id) {
            setPreviewItem(null);
          }

          toast.success("Media deleted successfully.");
        } catch (error) {
          toast.error(error?.message || "Unable to delete media.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Bulk delete
  |--------------------------------------------------------------------------
  */

  const handleBulkDelete = (ids, clear) => {
    if (!ids?.length) {
      return;
    }

    setConfirm({
      title: "Delete selected media?",

      message: `${ids.length} media item(s) will be permanently deleted.`,

      onConfirm: async () => {
        try {
          await removeMany(ids);

          clear();

          toast.success(`${ids.length} media item(s) deleted successfully.`);
        } catch (error) {
          toast.error(error?.message || "Unable to delete selected media.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  /*
  |--------------------------------------------------------------------------
  | Preview
  |--------------------------------------------------------------------------
  */

  const openPreview = (row) => {
    setPreviewItem(row);
  };

  /*
  |--------------------------------------------------------------------------
  | Row actions
  |--------------------------------------------------------------------------
  */

  const renderRowActions = (row) => {
    const id = getRowId(row);

    const type = normalizeType(row.type);

    const url = getMediaUrl(row);

    const hasPreview = Boolean(url);

    return (
      <RowActions
        actions={[
          /*
           * PREVIEW
           */
          {
            icon: Play,

            label:
              type === FRONTEND_TYPES.AUDIO
                ? hasPreview
                  ? "Preview audio"
                  : "No audio"
                : "Preview",

            disabled: !hasPreview,

            onClick: () => {
              if (!hasPreview) {
                toast.error("No media URL is available.");

                return;
              }

              openPreview(row);
            },
          },

          /*
           * EDIT
           */
          {
            icon: Pencil,

            label: "Edit",

            disabled: !id,

            onClick: () => openEditModal(row),
          },

          /*
           * PUBLISH / UNPUBLISH
           */
          row.status === "published"
            ? {
                icon: Undo2,

                label: "Unpublish",

                disabled: !id,

                onClick: () => handleUnpublish(row),
              }
            : {
                icon: Send,

                label: "Publish",

                disabled: !id,

                onClick: () => handlePublish(row),
              },

          /*
           * DELETE
           */
          {
            icon: Trash2,

            label: "Delete",

            tone: "danger",

            disabled: !id,

            onClick: () => handleDelete(row),
          },
        ]}
      />
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Table columns
  |--------------------------------------------------------------------------
  */

  const columns = [
    {
      key: "title",

      header: "Media",

      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-medium text-forest-900">
            {row.title || "Untitled media"}
          </p>

          <p className="text-xs text-slate-400">{getTypeLabel(row.type)}</p>
        </div>
      ),
    },

    {
      key: "type",

      header: "Type",

      render: (row) => <Badge tone="green">{getTypeLabel(row.type)}</Badge>,
    },

    {
      key: "category",

      header: "Category",

      render: (row) => row.category || "General",
    },

    {
      key: "size",

      header: "Size",

      render: (row) => formatBytes(Number(row.size) || 0),
    },

    {
      key: "status",

      header: "Status",

      render: (row) => <StatusBadge status={row.status} />,
    },

    {
      key: "publishedAt",

      header: "Published",

      render: (row) => formatDate(row.publishedAt),
    },
  ];

  /*
  |--------------------------------------------------------------------------
  | Page title
  |--------------------------------------------------------------------------
  */

  const pageTitle =
    fixedType === FRONTEND_TYPES.AUDIO
      ? "Audio"
      : fixedType === FRONTEND_TYPES.VIDEO
        ? "Videos"
        : fixedType === FRONTEND_TYPES.PHOTO
          ? "Photos"
          : "Media Gallery";

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <PageHeader
        title={pageTitle}
        description="Central media library. Uploaded assets are referenced by content on the website and inside the mobile application."
        actions={
          <>
            {/* View switch */}

            <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setView("grid")}
                className={`px-3 py-2 ${
                  view === "grid"
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-500"
                }`}
              >
                <Grid3X3 size={16} />
              </button>

              <button
                type="button"
                aria-label="List view"
                onClick={() => setView("list")}
                className={`px-3 py-2 ${
                  view === "list"
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-500"
                }`}
              >
                <List size={16} />
              </button>
            </div>

            <Button icon={Plus} onClick={openCreateModal}>
              Upload media
            </Button>
          </>
        }
      />

      {/* =====================================================
          TABS
      ====================================================== */}

      {!fixedType && (
        <div className="mb-4 flex items-center gap-1 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-3 text-sm font-medium ${
              activeTab === "all"
                ? "border-b-2 border-emerald-700 text-emerald-700"
                : "text-slate-500"
            }`}
          >
            All <span className="ml-1 text-xs">{normalizedItems.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(FRONTEND_TYPES.PHOTO)}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium ${
              activeTab === FRONTEND_TYPES.PHOTO
                ? "border-b-2 border-emerald-700 text-emerald-700"
                : "text-slate-500"
            }`}
          >
            <Images size={15} />
            Photos <span className="text-xs">{photoCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(FRONTEND_TYPES.VIDEO)}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium ${
              activeTab === FRONTEND_TYPES.VIDEO
                ? "border-b-2 border-emerald-700 text-emerald-700"
                : "text-slate-500"
            }`}
          >
            <Video size={15} />
            Videos <span className="text-xs">{videoCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(FRONTEND_TYPES.AUDIO)}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium ${
              activeTab === FRONTEND_TYPES.AUDIO
                ? "border-b-2 border-emerald-700 text-emerald-700"
                : "text-slate-500"
            }`}
          >
            <Music2 size={15} />
            Audio <span className="text-xs">{audioCount}</span>
          </button>
        </div>
      )}

      {/* =====================================================
          LOADING
      ====================================================== */}

      {loading ? (
        <LoadingState label="Loading media…" />
      ) : view === "list" ? (
        /* ===================================================
           LIST VIEW
           ================================================== */

        <DataTable
          columns={columns}
          rows={rows}
          error={error}
          onRetry={refetch}
          searchKeys={["title", "description", "category", "type"]}
          searchPlaceholder="Search media…"
          selectable
          onBulkDelete={handleBulkDelete}
          emptyTitle="No media found."
          emptyDescription="Upload photos, videos or audio to build your shared media library."
          emptyActionLabel="Upload media"
          onEmptyAction={openCreateModal}
          rowActions={renderRowActions}
        />
      ) : rows.length === 0 ? (
        /* ===================================================
           EMPTY GRID
           ================================================== */

        <Card>
          <EmptyState
            title="No media found."
            description="Upload photos, videos or audio to build your shared media library."
            actionLabel="Upload media"
            onAction={openCreateModal}
            icon={Images}
          />
        </Card>
      ) : (
        /* ===================================================
           GRID VIEW
           ================================================== */

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const id = getRowId(row);

            const type = normalizeType(row.type);

            const url = getMediaUrl(row);

            const Icon = getTypeIcon(type);

            return (
              <Card key={id} className="overflow-hidden">
                {/* Preview area */}

                <button
                  type="button"
                  onClick={() =>
                    url
                      ? openPreview(row)
                      : toast.error("No media URL is available.")
                  }
                  className="group flex h-32 w-full items-center justify-center overflow-hidden bg-ivory-200"
                >
                  {type === FRONTEND_TYPES.PHOTO && url ? (
                    <img
                      src={url}
                      alt={row.title || "Media"}
                      className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
                    />
                  ) : type === FRONTEND_TYPES.VIDEO && url ? (
                    <div className="relative h-full w-full">
                      <video
                        src={url}
                        preload="metadata"
                        muted
                        className="h-full w-full object-cover"
                      />

                      <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-emerald-700 shadow">
                          <Play size={17} fill="currentColor" />
                        </span>
                      </div>
                    </div>
                  ) : type === FRONTEND_TYPES.AUDIO && url ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                        <Music2 size={24} />
                      </span>

                      <span className="text-xs text-slate-500">
                        Audio preview
                      </span>
                    </div>
                  ) : (
                    <Icon size={28} className="text-emerald-700/40" />
                  )}
                </button>

                {/* Card body */}

                <div className="space-y-3 p-4">
                  <div>
                    <p className="truncate font-medium text-forest-900">
                      {row.title || "Untitled media"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {row.category || "General"} ·{" "}
                      {formatBytes(Number(row.size) || 0)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={row.status} />

                    {renderRowActions(row)}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* =====================================================
          CREATE / EDIT MODAL
      ====================================================== */}

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={modal?.mode === "edit" ? "Edit media" : "Upload media"}
        description="Upload an asset to the shared media library."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={uploading}
            >
              Cancel
            </Button>

            <Button
              onClick={handleSave}
              loading={uploading}
              disabled={uploading}
            >
              {uploading ? "Uploading…" : "Save media"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {/* Title */}

          <Input
            label="Title"
            name="title"
            required
            value={form.values.title}
            onChange={form.handleChange}
            error={form.errors?.title}
          />

          {/* Type */}

          <Select
            label="Media type"
            name="type"
            value={form.values.type}
            onChange={form.handleChange}
            disabled={modal?.mode === "edit"}
            options={[
              {
                value: FRONTEND_TYPES.PHOTO,
                label: "Photo",
              },
              {
                value: FRONTEND_TYPES.VIDEO,
                label: "Video",
              },
              {
                value: FRONTEND_TYPES.AUDIO,
                label: "Audio",
              },
            ]}
          />

          {/* Description */}

          <Textarea
            label="Description"
            name="description"
            value={form.values.description}
            onChange={form.handleChange}
          />

          {/* Category / Status */}

          <FormGrid>
            <Input
              label="Category"
              name="category"
              value={form.values.category}
              onChange={form.handleChange}
            />

            <Select
              label="Status"
              name="status"
              value={form.values.status}
              onChange={form.handleChange}
              options={["draft", "published", "archived"]}
            />
          </FormGrid>

          {/* Tags */}

          <TagInput
            label="Tags"
            value={form.values.tags || []}
            onChange={(value) => form.setValue("tags", value)}
          />

          {/* Existing URL */}

          {form.values.url && !form.values.file && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-medium text-slate-500">Current file</p>

              <p className="mt-1 break-all text-xs text-slate-600">
                {form.values.url}
              </p>
            </div>
          )}

          {/* File upload */}

          <FileUpload
            label={modal?.mode === "edit" ? "Replace file" : "Select file"}
            type={
              form.values.type === FRONTEND_TYPES.PHOTO
                ? "image"
                : form.values.type
            }
            multiple={false}
            onChange={handleFileChange}
          />

          {/* Selected file */}

          {form.values.file instanceof File && (
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
              <p className="text-xs font-medium text-emerald-800">
                Selected file
              </p>

              <p className="mt-1 truncate text-xs text-emerald-700">
                {form.values.file.name}
              </p>

              <p className="mt-1 text-[11px] text-emerald-600">
                {formatBytes(form.values.file.size)}
              </p>
            </div>
          )}

          {/* Local audio preview */}

          {form.values.type === FRONTEND_TYPES.AUDIO &&
            localAudioPreviewUrl && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-medium text-slate-600">
                  Selected audio preview
                </p>

                <AudioPlayer
                  src={localAudioPreviewUrl}
                  title={form.values.file?.name || "Audio preview"}
                  fallbackDuration={0}
                />
              </div>
            )}

          {/* Upload progress */}

          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Uploading file…</span>

                <span>{uploadProgress}%</span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{
                    width: `${uploadProgress}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* =====================================================
          PREVIEW MODAL
      ====================================================== */}

      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || "Media preview"}
        size="lg"
      >
        {previewItem && (
          <div className="space-y-4">
            {/*
             * PHOTO
             */}

            {normalizeType(previewItem.type) === FRONTEND_TYPES.PHOTO &&
              getMediaUrl(previewItem) && (
                <div className="overflow-hidden rounded-xl bg-slate-50">
                  <img
                    src={getMediaUrl(previewItem)}
                    alt={previewItem.title || "Media"}
                    className="max-h-[70vh] w-full object-contain"
                  />
                </div>
              )}

            {/*
             * VIDEO
             */}

            {normalizeType(previewItem.type) === FRONTEND_TYPES.VIDEO &&
              getMediaUrl(previewItem) && (
                <video
                  src={getMediaUrl(previewItem)}
                  controls
                  preload="metadata"
                  className="max-h-[70vh] w-full rounded-xl"
                />
              )}

            {/*
             * AUDIO
             */}

            {normalizeType(previewItem.type) === FRONTEND_TYPES.AUDIO &&
              getMediaUrl(previewItem) && (
                <AudioPlayer
                  src={getMediaUrl(previewItem)}
                  title={previewItem.title || "Audio"}
                  fallbackDuration={Number(previewItem.duration) || 0}
                />
              )}

            {/*
             * No URL
             */}

            {!getMediaUrl(previewItem) && (
              <div className="flex h-40 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400">
                No media file is attached.
              </div>
            )}

            {/*
             * Metadata
             */}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div>
                <p className="text-slate-400">Type</p>

                <p className="mt-1 font-medium text-slate-700">
                  {getTypeLabel(previewItem.type)}
                </p>
              </div>

              <div>
                <p className="text-slate-400">Status</p>

                <div className="mt-1">
                  <StatusBadge status={previewItem.status} />
                </div>
              </div>

              <div>
                <p className="text-slate-400">Size</p>

                <p className="mt-1 font-medium text-slate-700">
                  {formatBytes(Number(previewItem.size) || 0)}
                </p>
              </div>

              <div>
                <p className="text-slate-400">Category</p>

                <p className="mt-1 font-medium text-slate-700">
                  {previewItem.category || "General"}
                </p>
              </div>
            </div>

            {/*
             * Audio URL
             */}

            {normalizeType(previewItem.type) === FRONTEND_TYPES.AUDIO &&
              getMediaUrl(previewItem) && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Audio URL
                  </p>

                  <p className="mt-1 break-all text-xs text-slate-600">
                    {getMediaUrl(previewItem)}
                  </p>
                </div>
              )}
          </div>
        )}
      </Modal>

      {/* =====================================================
          DELETE CONFIRM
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

export default MediaLibrary;
