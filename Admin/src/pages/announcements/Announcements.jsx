import { useState } from "react";
import {
  Eye,
  Megaphone,
  Pencil,
  Plus,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import RowActions from "../../components/common/RowActions";
import Badge, { StatusBadge } from "../../components/common/Badge";

import {
  Input,
  Textarea,
  Select,
  DateInput,
  FormGrid,
  Checkbox,
} from "../../components/forms/FormControls";

import useResource from "../../hooks/useResource";
import { announcementService } from "../../services/settingsService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { required } from "../../utils/validators";

/* =========================================================
   CONSTANTS
========================================================= */

const TYPES = ["General", "Important", "Event", "App Update"];

const PRIORITIES = ["Low", "Normal", "High"];

/*
 * IMPORTANT:
 *
 * Backend has an AUDIENCES enum.
 *
 * Exact enum values were not provided,
 * therefore we intentionally keep audience
 * as a text input instead of inventing values.
 */

/* =========================================================
   EMPTY FORM
========================================================= */

const empty = {
  title: "",
  message: "",

  type: "General",
  priority: "Normal",

  audience: "",
  link: "",

  startAt: "",
  endAt: "",

  status: "draft",

  featured: false,

  publishedAt: "",
};

/* =========================================================
   HELPERS
========================================================= */

const getId = (item) => {
  return item?.id || item?._id || null;
};

const normalizeDate = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
};

const normalizeAnnouncement = (record) => {
  if (!record) {
    return {
      ...empty,
    };
  }

  return {
    ...empty,

    ...record,

    id: getId(record),

    title: record?.title || "",

    message: record?.message || "",

    type: record?.type || "General",

    priority: record?.priority || "Normal",

    audience: record?.audience || "",

    link: record?.link || "",

    startAt: normalizeDate(record?.startAt),

    endAt: normalizeDate(record?.endAt),

    status: record?.status || "draft",

    featured: Boolean(record?.featured),

    publishedAt: record?.publishedAt || "",
  };
};

/* =========================================================
   COMPONENT
========================================================= */

export function Announcements() {
  const {
    items = [],
    loading,
    error,
    refetch,
    create,
    update,
    remove,
  } = useResource(announcementService);

  /* =======================================================
     STATE
  ======================================================= */

  const [modal, setModal] = useState(null);

  const [viewModal, setViewModal] = useState(null);

  const [confirm, setConfirm] = useState(null);

  const [actionLoading, setActionLoading] = useState(null);

  const toast = useToast();

  /* =======================================================
     FORM
  ======================================================= */

  const form = useForm(empty, {
    title: [required],
    message: [required],
  });

  /* =======================================================
     OPEN CREATE / EDIT MODAL
  ======================================================= */

  const openModal = (record = null) => {
    if (record) {
      form.reset(normalizeAnnouncement(record));

      setModal({
        mode: "edit",
        id: getId(record),
      });

      return;
    }

    form.reset({
      ...empty,
    });

    setModal({
      mode: "create",
      id: null,
    });
  };

  /* =======================================================
     CLOSE CREATE / EDIT MODAL
  ======================================================= */

  const closeModal = () => {
    if (form.submitting) {
      return;
    }

    setModal(null);

    form.reset({
      ...empty,
    });
  };

  /* =======================================================
     OPEN VIEW MODAL
  ======================================================= */

  const openViewModal = (record) => {
    if (!record) {
      return;
    }

    setViewModal(record);
  };

  /* =======================================================
     CLOSE VIEW MODAL
  ======================================================= */

  const closeViewModal = () => {
    setViewModal(null);
  };

  /* =======================================================
     PREPARE PAYLOAD
     
     EXACT BACKEND FIELDS:
     
     title
     message
     type
     priority
     audience
     link
     startAt
     endAt
     status
     featured
     publishedAt
  ======================================================= */

  const preparePayload = (values, status = values.status) => {
    return {
      title: values.title?.trim() || "",

      message: values.message || "",

      type: values.type || "General",

      priority: values.priority || "Normal",

      audience: values.audience?.trim() || "",

      link: values.link?.trim() || "",

      startAt: values.startAt || null,

      endAt: values.endAt || null,

      status,

      featured: Boolean(values.featured),

      publishedAt:
        status === "published"
          ? values.publishedAt || new Date().toISOString()
          : values.publishedAt || null,
    };
  };

  /* =======================================================
     SAVE
  ======================================================= */

  const save = form.handleSubmit(async (values) => {
    if (!modal) {
      return;
    }

    try {
      const payload = preparePayload(values, values.status || "draft");

      if (modal.mode === "create") {
        await create(payload);

        toast.success("Announcement created successfully.");
      } else {
        if (!modal.id) {
          throw new Error("Announcement ID is missing.");
        }

        await update(modal.id, payload);

        toast.success("Announcement updated successfully.");
      }

      setModal(null);

      form.reset({
        ...empty,
      });

      await refetch();
    } catch (error) {
      toast.error(error?.message || "Unable to save announcement.");
    }
  });

  /* =======================================================
     PUBLISH
  ======================================================= */

  const handlePublish = async (record) => {
    const id = getId(record);

    if (!id) {
      toast.error("Announcement ID is missing.");

      return;
    }

    try {
      setActionLoading(`publish-${id}`);

      await update(id, {
        status: "published",

        publishedAt: record.publishedAt || new Date().toISOString(),
      });

      await refetch();

      toast.success("Announcement published successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to publish announcement.");
    } finally {
      setActionLoading(null);
    }
  };

  /* =======================================================
     UNPUBLISH
  ======================================================= */

  const handleUnpublish = async (record) => {
    const id = getId(record);

    if (!id) {
      toast.error("Announcement ID is missing.");

      return;
    }

    try {
      setActionLoading(`unpublish-${id}`);

      await update(id, {
        status: "draft",
      });

      await refetch();

      toast.success("Announcement unpublished successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to unpublish announcement.");
    } finally {
      setActionLoading(null);
    }
  };

  /* =======================================================
     DELETE
  ======================================================= */

  const handleDelete = (record) => {
    const id = getId(record);

    if (!id) {
      toast.error("Announcement ID is missing.");

      return;
    }

    setConfirm({
      title: "Delete this announcement?",

      message: `“${record.title || "Untitled announcement"}” will be permanently deleted.`,

      onConfirm: async () => {
        try {
          setActionLoading(`delete-${id}`);

          await remove(id);

          await refetch();

          toast.success("Announcement deleted successfully.");
        } catch (error) {
          toast.error(error?.message || "Unable to delete announcement.");
        } finally {
          setActionLoading(null);

          setConfirm(null);
        }
      },
    });
  };

  /* =======================================================
     BULK DELETE
     
     Backend does not expose /bulk-delete.
     
     Therefore individual DELETE requests
     are intentionally used.
  ======================================================= */

  const handleBulkDelete = (ids, clear) => {
    if (!ids?.length) {
      return;
    }

    setConfirm({
      title: "Delete selected announcements?",

      message: `${ids.length} announcement(s) will be permanently deleted.`,

      onConfirm: async () => {
        try {
          setActionLoading("bulk-delete");

          await Promise.all(ids.map((id) => remove(id)));

          clear();

          await refetch();

          toast.success(`${ids.length} announcement(s) deleted successfully.`);
        } catch (error) {
          toast.error(
            error?.message || "Unable to delete selected announcements.",
          );
        } finally {
          setActionLoading(null);

          setConfirm(null);
        }
      },
    });
  };

  /* =======================================================
     TABLE COLUMNS
  ======================================================= */

  const columns = [
    {
      key: "title",

      header: "Title",

      render: (record) => (
        <div className="min-w-[14rem]">
          <p className="font-medium text-forest-900">
            {record.title || "Untitled announcement"}
          </p>

          {record.message && (
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
              {record.message}
            </p>
          )}
        </div>
      ),
    },

    {
      key: "type",

      header: "Type",

      render: (record) => (
        <Badge tone={record.type === "Important" ? "gold" : "green"}>
          {record.type || "General"}
        </Badge>
      ),
    },

    {
      key: "priority",

      header: "Priority",

      render: (record) => {
        const tone = record.priority === "High" ? "gold" : "green";

        return <Badge tone={tone}>{record.priority || "Normal"}</Badge>;
      },
    },

    {
      key: "audience",

      header: "Audience",

      render: (record) => record.audience || "—",
    },

    {
      key: "startAt",

      header: "Start",

      render: (record) => formatDate(record.startAt),
    },

    {
      key: "endAt",

      header: "End",

      render: (record) => formatDate(record.endAt),
    },

    {
      key: "status",

      header: "Status",

      render: (record) => <StatusBadge status={record.status} />,
    },

    {
      key: "featured",

      header: "Featured",

      sortable: false,

      render: (record) =>
        record.featured ? (
          <Badge tone="gold">Featured</Badge>
        ) : (
          <span className="text-xs text-slate-400">No</span>
        ),
    },
  ];

  /* =======================================================
     ROW ACTIONS
  ======================================================= */

  const rowActions = (record) => {
    const id = getId(record);

    const published = record.status === "published";

    const busy = actionLoading !== null;

    return (
      <RowActions
        actions={[
          /* VIEW */
          {
            icon: Eye,

            label: "View",

            disabled: !id || busy,

            onClick: () => openViewModal(record),
          },

          /* EDIT */
          {
            icon: Pencil,

            label: "Edit",

            disabled: !id || busy,

            onClick: () => openModal(record),
          },

          /* PUBLISH / UNPUBLISH */
          published
            ? {
                icon: Undo2,

                label: "Unpublish",

                disabled: !id || busy,

                loading: actionLoading === `unpublish-${id}`,

                onClick: () => handleUnpublish(record),
              }
            : {
                icon: Send,

                label: "Publish",

                disabled: !id || record.status === "archived" || busy,

                loading: actionLoading === `publish-${id}`,

                onClick: () => handlePublish(record),
              },

          /* DELETE */
          {
            icon: Trash2,

            label: "Delete",

            tone: "danger",

            disabled: !id || busy,

            loading: actionLoading === `delete-${id}`,

            onClick: () => handleDelete(record),
          },
        ]}
      />
    );
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <>
      {/* ===================================================
          PAGE HEADER
      =================================================== */}

      <PageHeader
        title="Announcements"
        description="Short notices displayed on the website and inside the mobile application."
        actions={
          <Button icon={Plus} onClick={() => openModal(null)}>
            Add announcement
          </Button>
        }
      />

      {/* ===================================================
          DATA TABLE
      =================================================== */}

      <DataTable
        columns={columns}
        rows={items}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={["title", "message", "type", "priority", "audience"]}
        searchPlaceholder="Search announcements…"
        selectable
        onBulkDelete={handleBulkDelete}
        emptyTitle="No announcements found."
        emptyDescription="Create an announcement to notify visitors and app users."
        emptyActionLabel="Add announcement"
        onEmptyAction={() => openModal(null)}
        mobileCard={(record) => (
          <div className="space-y-3">
            {/* TITLE */}

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-forest-900">
                  {record.title || "Untitled announcement"}
                </p>

                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {record.message || "—"}
                </p>
              </div>

              <StatusBadge status={record.status} />
            </div>

            {/* META */}

            <div className="flex flex-wrap gap-2">
              <Badge tone="green">{record.type || "General"}</Badge>

              <Badge tone="green">{record.priority || "Normal"}</Badge>

              {record.featured && <Badge tone="gold">Featured</Badge>}
            </div>

            {/* DATES */}

            {(record.startAt || record.endAt) && (
              <div className="text-xs text-slate-500">
                <span className="font-medium text-slate-600">Active:</span>{" "}
                {formatDate(record.startAt)} → {formatDate(record.endAt)}
              </div>
            )}

            {/* AUDIENCE */}

            {record.audience && (
              <div className="text-xs text-slate-500">
                <span className="font-medium text-slate-600">Audience:</span>{" "}
                {record.audience}
              </div>
            )}
          </div>
        )}
        rowActions={rowActions}
      />

      {/* ===================================================
          CREATE / EDIT MODAL
      =================================================== */}

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={
          modal?.mode === "edit" ? "Edit announcement" : "New announcement"
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={form.submitting}
            >
              Cancel
            </Button>

            <Button loading={form.submitting} onClick={save} icon={Megaphone}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {/* TITLE */}

          <Input
            label="Title"
            name="title"
            required
            value={form.values.title}
            onChange={form.handleChange}
            error={form.errors.title}
            placeholder="Announcement title"
          />

          {/* MESSAGE */}

          <Textarea
            label="Message"
            name="message"
            required
            rows={5}
            value={form.values.message}
            onChange={form.handleChange}
            error={form.errors.message}
            placeholder="Write announcement message..."
          />

          {/* TYPE + PRIORITY */}

          <FormGrid cols={2}>
            <Select
              label="Type"
              name="type"
              value={form.values.type}
              onChange={form.handleChange}
              options={TYPES}
            />

            <Select
              label="Priority"
              name="priority"
              value={form.values.priority}
              onChange={form.handleChange}
              options={PRIORITIES}
            />
          </FormGrid>

          {/* AUDIENCE */}

          <Input
            label="Audience"
            name="audience"
            value={form.values.audience}
            onChange={form.handleChange}
            placeholder="Enter backend-supported audience"
          />

          {/* LINK */}

          <Input
            label="Link"
            name="link"
            value={form.values.link}
            onChange={form.handleChange}
            placeholder="https://example.com"
          />

          {/* DATES */}

          <FormGrid cols={2}>
            <DateInput
              label="Start date"
              name="startAt"
              value={form.values.startAt}
              onChange={form.handleChange}
            />

            <DateInput
              label="End date"
              name="endAt"
              value={form.values.endAt}
              onChange={form.handleChange}
            />
          </FormGrid>

          {/* STATUS */}

          <Select
            label="Status"
            name="status"
            value={form.values.status}
            onChange={form.handleChange}
            options={["draft", "published", "archived"]}
          />

          {/* FEATURED */}

          <div className="rounded-lg border border-slate-200 p-3">
            <Checkbox
              label="Featured announcement"
              checked={Boolean(form.values.featured)}
              onChange={(checked) => form.setValue("featured", checked)}
            />
          </div>
        </div>
      </Modal>

      {/* ===================================================
          VIEW ANNOUNCEMENT MODAL
      =================================================== */}

      <Modal
        open={Boolean(viewModal)}
        onClose={closeViewModal}
        title="Announcement details"
        footer={
          <Button variant="secondary" onClick={closeViewModal}>
            Close
          </Button>
        }
      >
        {viewModal && (
          <div className="space-y-5">
            {/* TITLE */}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Title
              </p>

              <h3 className="mt-1 text-lg font-semibold text-forest-900">
                {viewModal.title || "Untitled announcement"}
              </h3>
            </div>

            {/* MESSAGE */}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Message
              </p>

              <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 whitespace-pre-wrap">
                {viewModal.message || "—"}
              </div>
            </div>

            {/* TYPE + PRIORITY + STATUS */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Type
                </p>

                <div className="mt-2">
                  <Badge
                    tone={viewModal.type === "Important" ? "gold" : "green"}
                  >
                    {viewModal.type || "General"}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Priority
                </p>

                <div className="mt-2">
                  <Badge
                    tone={viewModal.priority === "High" ? "gold" : "green"}
                  >
                    {viewModal.priority || "Normal"}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Status
                </p>

                <div className="mt-2">
                  <StatusBadge status={viewModal.status} />
                </div>
              </div>
            </div>

            {/* AUDIENCE */}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Audience
              </p>

              <p className="mt-1 text-sm text-slate-700">
                {viewModal.audience || "—"}
              </p>
            </div>

            {/* LINK */}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Link
              </p>

              {viewModal.link ? (
                <a
                  href={viewModal.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 block break-all text-sm text-emerald-700 underline hover:text-emerald-900"
                >
                  {viewModal.link}
                </a>
              ) : (
                <p className="mt-1 text-sm text-slate-500">—</p>
              )}
            </div>

            {/* DATES */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Start date
                </p>

                <p className="mt-1 text-sm text-slate-700">
                  {formatDate(viewModal.startAt)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  End date
                </p>

                <p className="mt-1 text-sm text-slate-700">
                  {formatDate(viewModal.endAt)}
                </p>
              </div>
            </div>

            {/* FEATURED */}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Featured
              </p>

              <div className="mt-2">
                {viewModal.featured ? (
                  <Badge tone="gold">Featured</Badge>
                ) : (
                  <span className="text-sm text-slate-500">No</span>
                )}
              </div>
            </div>

            {/* PUBLISHED DATE */}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Published date
              </p>

              <p className="mt-1 text-sm text-slate-700">
                {viewModal.publishedAt
                  ? formatDate(viewModal.publishedAt)
                  : "—"}
              </p>
            </div>

            {/* CREATED / UPDATED */}

            {(viewModal.createdAt || viewModal.updatedAt) && (
              <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Created
                  </p>

                  <p className="mt-1 text-sm text-slate-700">
                    {viewModal.createdAt
                      ? formatDate(viewModal.createdAt)
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Last updated
                  </p>

                  <p className="mt-1 text-sm text-slate-700">
                    {viewModal.updatedAt
                      ? formatDate(viewModal.updatedAt)
                      : "—"}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ===================================================
          CONFIRM DIALOG
      =================================================== */}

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

export default Announcements;
