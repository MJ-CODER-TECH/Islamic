import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  Pencil,
  Plus,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import RowActions from "../../components/common/RowActions";
import Tabs from "../../components/common/Tabs";
import { StatusBadge } from "../../components/common/Badge";
import FileUpload from "../../components/upload/FileUpload";
import { PlaceholderNotice } from "../../components/common/States";
import { Input, Textarea, Select } from "../../components/forms/FormControls";

import useResource from "../../hooks/useResource";
import { appNotificationService } from "../../services/appService";
import { upload } from "../../services/api";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { formatDateTime } from "../../utils/format";
import { required } from "../../utils/validators";

/*
 * Keep these values aligned with the backend
 * NOTIFICATION_AUDIENCES enum.
 *
 * If your backend constants use different values,
 * these are the values that should be changed.
 */
const AUDIENCES = [
  { value: "all", label: "All users" },
  { value: "app", label: "App users" },
  { value: "website", label: "Website subscribers" },
  { value: "administrators", label: "Administrators" },
];

const empty = {
  title: "",
  message: "",
  targetAudience: "all",
  scheduledAt: "",
  status: "draft",
  image: "",
};

function getId(item) {
  if (typeof item === "string") return item;

  return item?.id || item?._id || item?.$oid || "";
}

function normalizeDateTimeLocal(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);

  return localDate.toISOString().slice(0, 16);
}

async function uploadNotificationImage(file) {
  if (!file) return "";

  /*
   * FileUpload gives us the actual browser File object.
   * The backend expects an image URL, so upload it first.
   */
  if (typeof file === "string") {
    return file;
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await upload("/admin/uploads/image", formData);

  return (
    response?.data?.url ||
    response?.data?.fileUrl ||
    response?.data?.secureUrl ||
    response?.url ||
    ""
  );
}

export function AppNotifications() {
  const { items, loading, error, refetch, create, update, remove } =
    useResource(appNotificationService);

  const [tab, setTab] = useState("all");
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const toast = useToast();

  const form = useForm(empty, {
    title: [required],
    message: [required],
  });

  const rows =
    tab === "all"
      ? items
      : items.filter((notification) => notification.status === tab);

  const openModal = (row) => {
    if (row) {
      form.reset({
        ...empty,
        ...row,
        targetAudience: row.targetAudience || row.audience || "all",
        scheduledAt: normalizeDateTimeLocal(row.scheduledAt || row.schedule),
        image: row.image || "",
      });

      setModal({
        mode: "edit",
        id: getId(row),
      });

      return;
    }

    form.reset(empty);

    setModal({
      mode: "create",
      id: null,
    });
  };

  const preparePayload = async (values, status) => {
    let imageUrl = values.image || "";

    /*
     * If FileUpload returned a File object,
     * upload it before sending the notification payload.
     */
    if (imageUrl && typeof imageUrl !== "string") {
      setUploadingImage(true);

      try {
        imageUrl = await uploadNotificationImage(imageUrl);
      } finally {
        setUploadingImage(false);
      }
    }

    const payload = {
      title: values.title.trim(),
      message: values.message.trim(),
      targetAudience: values.targetAudience,
      status,
    };

    if (values.scheduledAt) {
      payload.scheduledAt = new Date(values.scheduledAt).toISOString();
    }

    if (imageUrl) {
      payload.image = imageUrl;
    }

    return payload;
  };

  const saveWith = (status, message) => {
    return form.handleSubmit(async (values) => {
      try {
        const payload = await preparePayload(values, status);

        if (modal.mode === "create") {
          await create(payload);
        } else {
          await update(modal.id, payload);
        }

        toast.success(message);
        setModal(null);
        await refetch();
      } catch (err) {
        toast.error(err?.message || "Failed to save notification.");
      }
    });
  };

  const sendNow = async (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Notification ID is missing.");
      return;
    }

    try {
      /*
       * IMPORTANT:
       * Do NOT update status directly to "sent".
       * Backend /send endpoint handles delivery/queueing.
       */
      await appNotificationService.send(id);

      toast.success("Notification queued for delivery.");

      await refetch();
    } catch (err) {
      toast.error(err?.message || "Failed to send notification.");
    }
  };

  const cancelSchedule = async (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Notification ID is missing.");
      return;
    }

    try {
      /*
       * Backend handles cancellation.
       */
      await appNotificationService.cancel(id);

      toast.success("Scheduled notification cancelled.");

      await refetch();
    } catch (err) {
      toast.error(err?.message || "Failed to cancel notification.");
    }
  };

  const deleteNotification = (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Notification ID is missing.");
      return;
    }

    setConfirm({
      title: "Delete this notification?",
      message: `“${row.title}” will be permanently deleted.`,

      onConfirm: async () => {
        try {
          await remove(id);

          toast.success("Notification deleted.");

          setConfirm(null);
          await refetch();
        } catch (err) {
          toast.error(err?.message || "Failed to delete notification.");
        }
      },
    });
  };

  const columns = [
    {
      key: "title",
      header: "Title",
      render: (row) => (
        <span className="font-medium text-forest-900">{row.title || "—"}</span>
      ),
    },

    {
      key: "message",
      header: "Message",
      render: (row) => (
        <span className="line-clamp-1 max-w-xs">{row.message || "—"}</span>
      ),
    },

    {
      key: "targetAudience",
      header: "Audience",
      render: (row) => {
        const audience = AUDIENCES.find(
          (item) => item.value === row.targetAudience,
        );

        return audience?.label || row.targetAudience || "—";
      },
    },

    {
      key: "scheduledAt",
      header: "Schedule",
      render: (row) =>
        row.scheduledAt ? formatDateTime(row.scheduledAt) : "—",
    },

    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <>
      <PageHeader
        title="App Notifications"
        description="Compose, schedule and manage push notifications for the mobile application."
        actions={
          <Button icon={Plus} onClick={() => openModal(null)}>
            New notification
          </Button>
        }
      />

      <PlaceholderNotice className="mb-4">
        Notifications are managed through the backend notification service. The
        admin panel only creates, schedules, sends and cancels notifications.
        Provider credentials such as FCM keys stay on the backend.
      </PlaceholderNotice>

      <Tabs
        className="mb-4"
        tabs={[
          {
            value: "all",
            label: "All",
            count: items.length,
          },
          {
            value: "draft",
            label: "Draft",
            count: items.filter((item) => item.status === "draft").length,
          },
          {
            value: "scheduled",
            label: "Scheduled",
            count: items.filter((item) => item.status === "scheduled").length,
          },
          {
            value: "sent",
            label: "Sent",
            count: items.filter((item) => item.status === "sent").length,
          },
          {
            value: "cancelled",
            label: "Cancelled",
            count: items.filter((item) => item.status === "cancelled").length,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={["title", "message", "targetAudience"]}
        searchPlaceholder="Search notifications…"
        emptyTitle="No notifications found."
        emptyDescription="Create a notification to reach mobile app users."
        emptyActionLabel="New notification"
        onEmptyAction={() => openModal(null)}
        rowActions={(row) => {
          const id = getId(row);

          return (
            <RowActions
              actions={[
                {
                  icon: Pencil,
                  label: "Edit",
                  onClick: () => openModal(row),
                  disabled: row.status === "sent",
                },

                row.status === "scheduled"
                  ? {
                      icon: XCircle,
                      label: "Cancel schedule",
                      onClick: () => cancelSchedule(row),
                    }
                  : {
                      icon: Send,
                      label: "Send now",
                      disabled: row.status === "sent",
                      onClick: () => sendNow(row),
                    },

                {
                  icon: Trash2,
                  label: "Delete",
                  tone: "danger",
                  onClick: () => deleteNotification(row),
                },
              ]}
            />
          );
        }}
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={
          modal?.mode === "edit" ? "Edit notification" : "New notification"
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>

            <Button
              variant="secondary"
              disabled={uploadingImage}
              onClick={saveWith("draft", "Notification saved as draft.")}
            >
              Save draft
            </Button>

            <Button
              variant="secondary"
              icon={CalendarClock}
              loading={form.submitting || uploadingImage}
              onClick={saveWith("scheduled", "Notification scheduled.")}
            >
              Schedule
            </Button>

            <Button
              icon={Send}
              loading={form.submitting || uploadingImage}
              onClick={saveWith("draft", "Notification saved as draft.")}
            >
              Send now
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Title"
            name="title"
            required
            value={form.values.title}
            onChange={form.handleChange}
            error={form.errors.title}
          />

          <Textarea
            label="Message"
            name="message"
            required
            rows={4}
            value={form.values.message}
            onChange={form.handleChange}
            error={form.errors.message}
          />

          <Select
            label="Target audience"
            name="targetAudience"
            value={form.values.targetAudience}
            onChange={form.handleChange}
            options={AUDIENCES}
          />

          <Input
            label="Schedule (date & time)"
            name="scheduledAt"
            type="datetime-local"
            value={form.values.scheduledAt}
            onChange={form.handleChange}
            hint="Leave empty if you want to send it later manually."
          />

          <FileUpload
            label="Notification image"
            type="image"
            maxSizeMb={3}
            onChange={(file) => form.setValue("image", file)}
          />

          {form.values.image && typeof form.values.image === "string" && (
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="mb-2 text-xs font-medium text-slate-500">
                Current notification image
              </p>

              <img
                src={form.values.image}
                alt="Notification"
                className="h-32 w-full rounded-lg object-cover"
              />
            </div>
          )}
        </div>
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

export default AppNotifications;
