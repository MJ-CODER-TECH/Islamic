import { useState } from "react";
import { Building2, Eye, Pencil, Plus, Power, Trash2 } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import RowActions from "../../components/common/RowActions";
import { StatusBadge } from "../../components/common/Badge";
import FileUpload from "../../components/upload/FileUpload";
import { PlaceholderNotice } from "../../components/common/States";
import {
  Input,
  Textarea,
  Select,
  FormGrid,
} from "../../components/forms/FormControls";

import useResource from "../../hooks/useResource";
import { centerService } from "../../services/centerService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";

import { isEmail, required } from "../../utils/validators";
import { upload, USE_MOCK, mockRequest } from "../../services/api";

const empty = {
  name: "",
  city: "",
  state: "",
  country: "",
  address: "",
  phone: "",
  email: "",
  mapUrl: "",
  latitude: "",
  longitude: "",
  description: "",
  status: "active",
  image: null,
};

const getId = (item) => item?.id || item?._id;

const getUploadUrl = (response) =>
  response?.data?.url ||
  response?.data?.file?.url ||
  response?.url ||
  response?.file?.url ||
  "";

async function uploadCenterImage(file) {
  if (!file) return null;

  if (USE_MOCK) {
    const response = await mockRequest(
      {
        url: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
        type: file.type,
      },
      250,
    );

    return response.url;
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await upload("/admin/uploads/image", formData);

  const url = getUploadUrl(response);

  if (!url) {
    throw new Error("Image upload succeeded but no image URL was returned.");
  }

  return url;
}

function normalizeNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : undefined;
}

export function Centers() {
  const { items, loading, error, refetch, create, update, remove } =
    useResource(centerService);

  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [viewModal, setViewModal] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const toast = useToast();

  const form = useForm(empty, {
    name: [required],
    city: [required],
    email: [(v) => (!v || isEmail(v) ? "" : "Enter a valid email address.")],
  });

  const rows = items.filter((center) => !status || center.status === status);

  const openModal = (row) => {
    if (row) {
      form.reset({
        ...empty,
        ...row,
        latitude:
          row.latitude !== undefined && row.latitude !== null
            ? String(row.latitude)
            : "",
        longitude:
          row.longitude !== undefined && row.longitude !== null
            ? String(row.longitude)
            : "",
        image: row.image || null,
      });
    } else {
      form.reset({
        ...empty,
        order: undefined,
      });
    }

    setModal({
      mode: row ? "edit" : "create",
      id: getId(row),
    });
  };

  const preparePayload = async (values) => {
    let image = values.image;

    /*
     * If FileUpload returned a real File,
     * upload it first and save only the returned URL.
     */
    if (image instanceof File) {
      setUploadingImage(true);

      try {
        image = await uploadCenterImage(image);
      } finally {
        setUploadingImage(false);
      }
    }

    const payload = {
      name: values.name?.trim() || "",
      city: values.city?.trim() || "",
      state: values.state?.trim() || "",
      country: values.country?.trim() || "",
      address: values.address?.trim() || "",
      phone: values.phone?.trim() || "",
      email: values.email?.trim() || "",
      mapUrl: values.mapUrl?.trim() || "",
      description: values.description || "",
      status: values.status || "active",
      image: image || "",
    };

    const latitude = normalizeNumber(values.latitude);
    const longitude = normalizeNumber(values.longitude);

    if (latitude !== undefined) {
      payload.latitude = latitude;
    }

    if (longitude !== undefined) {
      payload.longitude = longitude;
    }

    return payload;
  };

  const save = form.handleSubmit(async (values) => {
    try {
      const payload = await preparePayload(values);

      if (modal.mode === "create") {
        await create(payload);
        toast.success("Center added successfully.");
      } else {
        await update(modal.id, payload);
        toast.success("Center updated successfully.");
      }

      setModal(null);
      await refetch();
    } catch (error) {
      toast.error(error?.message || "Failed to save center.");
    }
  });

  const toggleStatus = async (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Center ID is missing.");
      return;
    }

    try {
      await update(id, {
        status: row.status === "active" ? "disabled" : "active",
      });

      toast.success(
        row.status === "active" ? "Center disabled." : "Center enabled.",
      );

      await refetch();
    } catch (error) {
      toast.error(error?.message || "Failed to update status.");
    }
  };

  const deleteCenter = (row) => {
    const id = getId(row);

    if (!id) {
      toast.error("Center ID is missing.");
      return;
    }

    setConfirm({
      title: "Delete this center?",
      message: `“${row.name}” will be permanently deleted.`,
      onConfirm: async () => {
        try {
          await remove(id);
          toast.success("Center deleted successfully.");
          await refetch();
        } catch (error) {
          toast.error(error?.message || "Failed to delete center.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  const bulkDelete = (ids, clear) => {
    if (!ids?.length) return;

    setConfirm({
      title: "Delete selected centers?",
      message: `${ids.length} center(s) will be permanently deleted.`,
      onConfirm: async () => {
        try {
          /*
           * Backend Center service is normal CRUD.
           * There is no confirmed /bulk-delete endpoint.
           * Therefore delete records individually.
           */
          await Promise.all(ids.map((id) => remove(id)));

          clear();
          toast.success("Selected centers deleted.");
          await refetch();
        } catch (error) {
          toast.error(error?.message || "Some centers could not be deleted.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  const columns = [
    {
      key: "name",
      header: "Center",
      render: (row) => (
        <div>
          <span className="font-medium text-forest-900">{row.name || "—"}</span>

          {row.country && (
            <p className="text-xs text-slate-500 mt-0.5">
              {row.city || "—"}, {row.state || "—"}, {row.country}
            </p>
          )}
        </div>
      ),
    },

    {
      key: "city",
      header: "City",
      render: (row) => row.city || "—",
    },

    {
      key: "state",
      header: "State",
      render: (row) => row.state || "—",
    },

    {
      key: "phone",
      header: "Phone",
      render: (row) => row.phone || "—",
    },

    {
      key: "email",
      header: "Email",
      render: (row) => row.email || "—",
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
        title="Centers / Branches"
        description="Manage verified organizational centers and branches used by the website and mobile app."
        actions={
          <Button icon={Plus} onClick={() => openModal(null)}>
            Add center
          </Button>
        }
      />

      <PlaceholderNotice className="mb-4">
        Add only officially verified center information. Addresses, phone
        numbers, emails, map locations and images should be checked before
        making a center active.
      </PlaceholderNotice>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={[
          "name",
          "city",
          "state",
          "country",
          "address",
          "email",
          "phone",
        ]}
        searchPlaceholder="Search centers…"
        selectable
        onBulkDelete={bulkDelete}
        filters={
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="All statuses"
            options={["active", "disabled"]}
            className="w-36"
          />
        }
        emptyTitle="No centers found."
        emptyDescription="Add your first verified center or branch."
        emptyActionLabel="Add center"
        onEmptyAction={() => openModal(null)}
        mobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-forest-900">{row.name}</p>

              <StatusBadge status={row.status} />
            </div>

            <p className="text-xs text-slate-500">
              {[row.city, row.state, row.country].filter(Boolean).join(", ") ||
                "Location not provided"}
            </p>

            {row.phone && <p className="text-xs text-slate-500">{row.phone}</p>}

            {row.email && <p className="text-xs text-slate-500">{row.email}</p>}
          </div>
        )}
        rowActions={(row) => (
          <RowActions
            actions={[
              {
                icon: Eye,
                label: "View",
                onClick: () => setViewModal(row),
              },

              {
                icon: Pencil,
                label: "Edit",
                onClick: () => openModal(row),
              },

              {
                icon: Power,
                label: row.status === "active" ? "Disable" : "Enable",
                onClick: () => toggleStatus(row),
              },

              {
                icon: Trash2,
                label: "Delete",
                tone: "danger",
                onClick: () => deleteCenter(row),
              },
            ]}
          />
        )}
      />

      {/* =========================
          CREATE / EDIT MODAL
      ========================= */}

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === "edit" ? "Edit center" : "Add center"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>

            <Button
              loading={form.submitting || uploadingImage}
              onClick={save}
              icon={Building2}
            >
              {uploadingImage ? "Uploading image…" : "Save center"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Input
            label="Center name"
            name="name"
            required
            value={form.values.name}
            onChange={form.handleChange}
            error={form.errors.name}
            placeholder="Enter official center name"
          />

          <FormGrid>
            <Input
              label="City"
              name="city"
              required
              value={form.values.city}
              onChange={form.handleChange}
              error={form.errors.city}
              placeholder="Pune"
            />

            <Input
              label="State"
              name="state"
              value={form.values.state}
              onChange={form.handleChange}
              placeholder="Maharashtra"
            />

            <Input
              label="Country"
              name="country"
              value={form.values.country}
              onChange={form.handleChange}
              placeholder="India"
            />
          </FormGrid>

          <Textarea
            label="Address"
            name="address"
            rows={3}
            value={form.values.address}
            onChange={form.handleChange}
            placeholder="Full verified center address"
          />

          <FormGrid>
            <Input
              label="Phone"
              name="phone"
              value={form.values.phone}
              onChange={form.handleChange}
              placeholder="+91..."
            />

            <Input
              label="Email"
              name="email"
              type="email"
              value={form.values.email}
              onChange={form.handleChange}
              error={form.errors.email}
              placeholder="center@example.com"
            />
          </FormGrid>

          <Input
            label="Map location URL"
            name="mapUrl"
            value={form.values.mapUrl}
            onChange={form.handleChange}
            placeholder="https://maps.google.com/..."
          />

          <FormGrid>
            <Input
              label="Latitude"
              name="latitude"
              type="number"
              step="any"
              value={form.values.latitude}
              onChange={form.handleChange}
              placeholder="18.5204"
            />

            <Input
              label="Longitude"
              name="longitude"
              type="number"
              step="any"
              value={form.values.longitude}
              onChange={form.handleChange}
              placeholder="73.8567"
            />
          </FormGrid>

          <Textarea
            label="Description"
            name="description"
            rows={4}
            value={form.values.description}
            onChange={form.handleChange}
            placeholder="Approved description of this center…"
          />

          <FormGrid>
            <Select
              label="Status"
              name="status"
              value={form.values.status}
              onChange={form.handleChange}
              options={["active", "disabled"]}
            />
          </FormGrid>

          <FileUpload
            label="Center image"
            type="image"
            maxSizeMb={6}
            onChange={(file) => form.setValue("image", file)}
          />

          {typeof form.values.image === "string" && form.values.image && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-medium text-slate-600">
                Current center image
              </p>

              <img
                src={form.values.image}
                alt={form.values.name || "Center"}
                className="h-40 w-full rounded-lg object-cover"
              />
            </div>
          )}
        </div>
      </Modal>

      {/* =========================
          VIEW MODAL
      ========================= */}

      <Modal
        open={Boolean(viewModal)}
        onClose={() => setViewModal(null)}
        title="Center details"
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setViewModal(null)}>
            Close
          </Button>
        }
      >
        {viewModal && (
          <div className="space-y-5">
            {viewModal.image && (
              <img
                src={viewModal.image}
                alt={viewModal.name}
                className="h-56 w-full rounded-xl object-cover"
              />
            )}

            <div>
              <h3 className="text-xl font-semibold text-forest-900">
                {viewModal.name || "—"}
              </h3>

              <div className="mt-2">
                <StatusBadge status={viewModal.status} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Detail label="City" value={viewModal.city} />

              <Detail label="State" value={viewModal.state} />

              <Detail label="Country" value={viewModal.country} />

              <Detail label="Phone" value={viewModal.phone} />

              <Detail label="Email" value={viewModal.email} />

              <Detail label="Map URL" value={viewModal.mapUrl} />

              <Detail label="Latitude" value={viewModal.latitude} />

              <Detail label="Longitude" value={viewModal.longitude} />
            </div>

            <Detail label="Address" value={viewModal.address} />

            <Detail label="Description" value={viewModal.description} />

            <Detail label="Slug" value={viewModal.slug} />

            {viewModal.createdAt && (
              <Detail
                label="Created"
                value={new Date(viewModal.createdAt).toLocaleString()}
              />
            )}

            {viewModal.updatedAt && (
              <Detail
                label="Last updated"
                value={new Date(viewModal.updatedAt).toLocaleString()}
              />
            )}
          </div>
        )}
      </Modal>

      {/* =========================
          DELETE CONFIRMATION
      ========================= */}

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

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words text-sm text-slate-800">
        {value !== undefined && value !== null && String(value).trim() !== ""
          ? String(value)
          : "—"}
      </p>
    </div>
  );
}

export default Centers;
