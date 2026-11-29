import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Power, Trash2, Users2 } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import RowActions from "../../components/common/RowActions";
import { StatusBadge } from "../../components/common/Badge";
import FileUpload from "../../components/upload/FileUpload";
import {
  PlaceholderNotice,
  LoadingState,
} from "../../components/common/States";
import {
  Input,
  Textarea,
  Select,
  FormGrid,
} from "../../components/forms/FormControls";

import { organizationService } from "../../services/centerService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { required } from "../../utils/validators";

const emptyMember = {
  name: "",
  designation: "",
  bio: "",
  order: 1,
  status: "active",
  photo: "",
};

const getId = (item) => item?.id || item?._id;

export function Leadership() {
  const [section, setSection] = useState({
    title: "Leadership",
    intro: "",
    members: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const toast = useToast();

  const form = useForm(emptyMember, {
    name: [required],
    designation: [required],
  });

  /*
   * ---------------------------------------------------------
   * LOAD LEADERSHIP CMS SECTION
   * GET /api/v1/admin/website/leadership
   * ---------------------------------------------------------
   */
  const loadLeadership = async () => {
    setLoading(true);

    try {
      const response = await organizationService.getSection("leadership");

      const data = response?.data || {};

      setSection({
        title: data.title || "Leadership",
        intro: data.intro || "",
        members: Array.isArray(data.members) ? data.members : [],
        updatedAt: response?.updatedAt || null,
      });
    } catch (error) {
      toast.error(error?.message || "Failed to load leadership.");

      setSection({
        title: "Leadership",
        intro: "",
        members: [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeadership();
  }, []);

  /*
   * ---------------------------------------------------------
   * OPEN CREATE / EDIT / VIEW MODAL
   * ---------------------------------------------------------
   */
  const openModal = (row = null, mode = null) => {
    if (row) {
      form.reset({
        name: row.name || "",
        designation: row.designation || "",
        bio: row.bio || "",
        order: row.order || 1,
        status: row.status || "active",
        photo: row.photo || "",
      });

      setModal({
        mode: mode || "edit",
        id: getId(row),
        row,
      });

      return;
    }

    form.reset({
      ...emptyMember,
      order: section.members.length + 1,
    });

    setModal({
      mode: "create",
      id: null,
      row: null,
    });
  };

  /*
   * ---------------------------------------------------------
   * SAVE MEMBER
   * ---------------------------------------------------------
   */
  const save = form.handleSubmit(async (values) => {
    setSaving(true);

    try {
      const member = {
        ...values,
        order: Number(values.order) || 1,
      };

      let members = [...section.members];

      if (modal.mode === "create") {
        members.push({
          ...member,
          _id: crypto.randomUUID(),
        });
      } else {
        members = members.map((item) =>
          getId(item) === modal.id
            ? {
                ...item,
                ...member,
              }
            : item,
        );
      }

      members.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

      const payload = {
        title: section.title || "Leadership",
        intro: section.intro || "",
        members,
      };

      const response = await organizationService.updateSection(
        "leadership",
        payload,
      );

      const savedData = response?.data || payload;

      setSection((prev) => ({
        ...prev,
        ...savedData,
        members: Array.isArray(savedData.members) ? savedData.members : members,
        updatedAt: response?.updatedAt || new Date().toISOString(),
      }));

      setModal(null);

      toast.success(
        modal.mode === "create"
          ? "Leadership member added."
          : "Leadership member updated.",
      );
    } catch (error) {
      toast.error(error?.message || "Failed to save leadership member.");
    } finally {
      setSaving(false);
      form.setSubmitting?.(false);
    }
  });

  /*
   * ---------------------------------------------------------
   * TOGGLE MEMBER STATUS
   * ---------------------------------------------------------
   */
  const toggleStatus = async (row) => {
    setSaving(true);

    try {
      const members = section.members.map((item) =>
        getId(item) === getId(row)
          ? {
              ...item,
              status: item.status === "active" ? "disabled" : "active",
            }
          : item,
      );

      const payload = {
        title: section.title || "Leadership",
        intro: section.intro || "",
        members,
      };

      const response = await organizationService.updateSection(
        "leadership",
        payload,
      );

      const savedData = response?.data || payload;

      setSection((prev) => ({
        ...prev,
        ...savedData,
        members: Array.isArray(savedData.members) ? savedData.members : members,
      }));

      toast.success("Leadership status updated.");
    } catch (error) {
      toast.error(error?.message || "Failed to update leadership status.");
    } finally {
      setSaving(false);
    }
  };

  /*
   * ---------------------------------------------------------
   * DELETE MEMBER
   * ---------------------------------------------------------
   */
  const deleteMember = async (row) => {
    setSaving(true);

    try {
      const members = section.members.filter(
        (item) => getId(item) !== getId(row),
      );

      const payload = {
        title: section.title || "Leadership",
        intro: section.intro || "",
        members,
      };

      const response = await organizationService.updateSection(
        "leadership",
        payload,
      );

      const savedData = response?.data || payload;

      setSection((prev) => ({
        ...prev,
        ...savedData,
        members: Array.isArray(savedData.members) ? savedData.members : members,
      }));

      toast.success("Leadership member deleted.");
    } catch (error) {
      toast.error(error?.message || "Failed to delete leadership member.");
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  /*
   * ---------------------------------------------------------
   * BULK DELETE
   * ---------------------------------------------------------
   */
  const deleteSelected = async (ids, clear) => {
    setSaving(true);

    try {
      const members = section.members.filter(
        (item) => !ids.includes(getId(item)),
      );

      const payload = {
        title: section.title || "Leadership",
        intro: section.intro || "",
        members,
      };

      const response = await organizationService.updateSection(
        "leadership",
        payload,
      );

      const savedData = response?.data || payload;

      setSection((prev) => ({
        ...prev,
        ...savedData,
        members: Array.isArray(savedData.members) ? savedData.members : members,
      }));

      clear();

      toast.success("Selected records deleted.");
    } catch (error) {
      toast.error(error?.message || "Failed to delete selected records.");
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  /*
   * ---------------------------------------------------------
   * TABLE COLUMNS
   * ---------------------------------------------------------
   */
  const columns = [
    {
      key: "order",
      header: "Order",
      className: "w-16",
      render: (row) => row.order || "-",
    },

    {
      key: "name",
      header: "Name",
      render: (row) => (
        <span className="font-medium text-forest-900">{row.name || "-"}</span>
      ),
    },

    {
      key: "designation",
      header: "Designation",
      render: (row) => row.designation || "-",
    },

    {
      key: "bio",
      header: "Short biography",
      render: (row) => (
        <span className="line-clamp-1 max-w-xs">{row.bio || "-"}</span>
      ),
    },

    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status || "active"} />,
    },
  ];

  if (loading) {
    return <LoadingState label="Loading leadership…" />;
  }

  return (
    <>
      <PageHeader
        title={section.title || "Leadership"}
        description="Leadership profiles shown on the website and mobile app."
        actions={
          <Button icon={Plus} onClick={() => openModal(null)}>
            Add member
          </Button>
        }
      />

      <PlaceholderNotice className="mb-4">
        Leadership profiles should only be published after official verification
        and approval.
      </PlaceholderNotice>

      {section.intro && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          {section.intro}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={Array.isArray(section.members) ? section.members : []}
        loading={loading || saving}
        searchKeys={["name", "designation", "bio"]}
        searchPlaceholder="Search leadership…"
        selectable
        getRowId={getId}
        onBulkDelete={(ids, clear) =>
          setConfirm({
            title: "Delete selected records?",
            message: `${ids.length} leadership record(s) will be deleted.`,
            onConfirm: () => deleteSelected(ids, clear),
          })
        }
        emptyTitle="No leadership records found."
        emptyDescription="Add leadership members after official approval."
        emptyActionLabel="Add member"
        onEmptyAction={() => openModal(null)}
        rowActions={(row) => (
          <RowActions
            actions={[
              {
                icon: Eye,
                label: "View",
                onClick: () => openModal(row, "view"),
              },

              {
                icon: Pencil,
                label: "Edit",
                onClick: () => openModal(row, "edit"),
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
                onClick: () =>
                  setConfirm({
                    title: "Delete this record?",
                    message: `“${row.name}” will be permanently deleted.`,
                    onConfirm: () => deleteMember(row),
                  }),
              },
            ]}
          />
        )}
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={
          modal?.mode === "view"
            ? "View leadership member"
            : modal?.mode === "edit"
              ? "Edit leadership member"
              : "Add leadership member"
        }
        footer={
          modal?.mode === "view" ? (
            <Button variant="secondary" onClick={() => setModal(null)}>
              Close
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setModal(null)}>
                Cancel
              </Button>

              <Button
                loading={saving || form.submitting}
                onClick={save}
                icon={Users2}
              >
                Save
              </Button>
            </>
          )
        }
      >
        <div className="space-y-4">
          {/* VIEW PHOTO */}
          {modal?.mode === "view" && (
            <div className="flex justify-center">
              {typeof modal?.row?.photo === "string" &&
              modal.row.photo.trim() ? (
                <img
                  src={modal.row.photo}
                  alt={modal.row.name || "Leadership member"}
                  className="h-28 w-28 rounded-full border-4 border-slate-100 object-cover"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Users2 size={38} />
                </div>
              )}
            </div>
          )}

          <FormGrid>
            <Input
              label="Name"
              name="name"
              required
              value={form.values.name}
              onChange={form.handleChange}
              error={form.errors.name}
              disabled={modal?.mode === "view"}
            />

            <Input
              label="Designation"
              name="designation"
              required
              value={form.values.designation}
              onChange={form.handleChange}
              error={form.errors.designation}
              disabled={modal?.mode === "view"}
            />
          </FormGrid>

          <Textarea
            label="Short biography"
            name="bio"
            rows={4}
            value={form.values.bio}
            onChange={form.handleChange}
            disabled={modal?.mode === "view"}
          />

          <FormGrid>
            <Input
              label="Display order"
              name="order"
              type="number"
              value={form.values.order}
              onChange={form.handleChange}
              disabled={modal?.mode === "view"}
            />

            <Select
              label="Status"
              name="status"
              value={form.values.status}
              onChange={form.handleChange}
              options={["active", "disabled"]}
              disabled={modal?.mode === "view"}
            />
          </FormGrid>

          {modal?.mode !== "view" && (
            <FileUpload
              label="Photo"
              type="image"
              maxSizeMb={4}
              onChange={(file) => form.setValue("photo", file)}
            />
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

export default Leadership;
