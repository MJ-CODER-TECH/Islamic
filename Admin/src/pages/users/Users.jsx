import { useMemo, useState } from "react";
import { KeyRound, Pencil, Plus, Power, Trash2, UserCog } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import RowActions from "../../components/common/RowActions";
import Badge, { StatusBadge } from "../../components/common/Badge";

import { Input, Select, FormGrid } from "../../components/forms/FormControls";

import useResource from "../../hooks/useResource";
import userService from "../../services/userService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";

import { formatDateTime, formatDate } from "../../utils/format";

import { isEmail, required } from "../../utils/validators";

// ============================================================
// OPTIONS
// ============================================================

const ROLE_OPTIONS = [
  "super_admin",
  "content_manager",
  "editor",
  "media_manager",
  "event_manager",
];

const STATUS_OPTIONS = ["active", "disabled"];

// ============================================================
// EMPTY FORM
// ============================================================

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  role: "editor",
  status: "active",
};

// ============================================================
// HELPERS
// ============================================================

const getId = (item) => item?.id || item?._id || item?.$oid || "";

const getRoleLabel = (role) => {
  if (!role) {
    return "—";
  }

  return String(role)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getStatus = (user) => {
  if (user?.status === "disabled") {
    return "disabled";
  }

  return user?.status || "active";
};

// ============================================================
// PASSWORD VALIDATION
// ============================================================

const validatePassword = (value) => {
  const password = String(value || "");

  if (!password.trim()) {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  return "";
};

// ============================================================
// USERS
// ============================================================

export function Users() {
  const { items, loading, error, refetch, create, update, remove } =
    useResource(userService);

  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [roleFilter, setRoleFilter] = useState("");

  const [modal, setModal] = useState(null);

  const [confirm, setConfirm] = useState(null);

  const [resettingId, setResettingId] = useState(null);

  const toast = useToast();

  // ----------------------------------------------------------
  // FORM
  // ----------------------------------------------------------

  const form = useForm(EMPTY_FORM, {
    name: [required],

    email: [
      required,

      (value) => (isEmail(value) ? "" : "Enter a valid email address."),
    ],

    password: [validatePassword],
  });

  // ==========================================================
  // FILTERED ROWS
  // ==========================================================

  const rows = useMemo(() => {
    const source = Array.isArray(items) ? items : [];

    return source.filter((user) => {
      if (!roleFilter) {
        return true;
      }

      return user?.role === roleFilter;
    });
  }, [items, roleFilter]);

  // ==========================================================
  // CREATE
  // ==========================================================

  const openCreate = () => {
    form.reset({
      ...EMPTY_FORM,
    });

    setModal({
      mode: "create",
      id: null,
    });
  };

  // ==========================================================
  // EDIT
  // ==========================================================

  const openEdit = (row) => {
    form.reset({
      name: row?.name || "",

      email: row?.email || "",

      password: "",

      role: row?.role || "editor",

      status: getStatus(row),
    });

    setModal({
      mode: "edit",
      id: getId(row),
    });
  };

  // ==========================================================
  // CLOSE MODAL
  // ==========================================================

  const closeModal = () => {
    if (form.submitting) {
      return;
    }

    setModal(null);

    form.reset({
      ...EMPTY_FORM,
    });
  };

  // ==========================================================
  // SAVE
  // ==========================================================

  const save = form.handleSubmit(async (values) => {
    try {
      // ====================================================
      // CREATE ADMIN
      // ====================================================

      if (modal?.mode === "create") {
        await create({
          name: values.name.trim(),

          email: values.email.trim().toLowerCase(),

          password: values.password,

          role: values.role,

          status: values.status,
        });

        toast?.success?.("Administrator added.");
      }

      // ====================================================
      // EDIT ADMIN
      // ====================================================
      else {
        await update(modal.id, {
          name: values.name.trim(),

          email: values.email.trim().toLowerCase(),

          role: values.role,

          status: values.status,
        });

        toast?.success?.("Administrator updated.");
      }

      // Close after successful save
      setModal(null);

      form.reset({
        ...EMPTY_FORM,
      });
    } catch (err) {
      toast?.error?.(err?.message || "Failed to save administrator.");
    }
  });

  // ==========================================================
  // RESET PASSWORD
  // ==========================================================

  const handleResetPassword = async (row) => {
    const id = getId(row);

    if (!id) {
      toast?.error?.("Administrator ID is missing.");

      return;
    }

    try {
      setResettingId(id);

      const response = await userService.resetPassword(id);

      toast?.success?.(response?.message || "Password reset link sent.");
    } catch (err) {
      toast?.error?.(err?.message || "Failed to reset password.");
    } finally {
      setResettingId(null);
    }
  };

  // ==========================================================
  // TOGGLE STATUS
  // ==========================================================

  const handleToggleStatus = async (row) => {
    const id = getId(row);

    if (!id) {
      toast?.error?.("Administrator ID is missing.");

      return;
    }

    const currentStatus = getStatus(row);

    const nextStatus = currentStatus === "active" ? "disabled" : "active";

    try {
      await update(id, {
        status: nextStatus,
      });

      toast?.success?.(
        nextStatus === "active"
          ? "Administrator enabled."
          : "Administrator disabled.",
      );
    } catch (err) {
      toast?.error?.(err?.message || "Failed to update account status.");
    }
  };

  // ==========================================================
  // DELETE
  // ==========================================================

  const askDelete = (row) => {
    const id = getId(row);

    if (!id) {
      toast?.error?.("Administrator ID is missing.");

      return;
    }

    setConfirm({
      title: "Delete this administrator?",

      message: `“${
        row?.name || row?.email || "Administrator"
      }” will lose access to the admin panel.`,

      onConfirm: async () => {
        try {
          await remove(id);

          toast?.success?.("Administrator deleted.");

          setConfirm(null);
        } catch (err) {
          toast?.error?.(err?.message || "Failed to delete administrator.");
        }
      },
    });
  };

  // ==========================================================
  // TABLE COLUMNS
  // ==========================================================

  const columns = [
    {
      key: "name",

      header: "Name",

      render: (row) => (
        <span className="font-medium text-forest-900">{row?.name || "—"}</span>
      ),
    },

    {
      key: "email",

      header: "Email",

      render: (row) => (
        <span className="text-slate-700">{row?.email || "—"}</span>
      ),
    },

    {
      key: "role",

      header: "Role",

      render: (row) => <Badge tone="green">{getRoleLabel(row?.role)}</Badge>,
    },

    {
      key: "status",

      header: "Status",

      render: (row) => <StatusBadge status={getStatus(row)} />,
    },

    {
      key: "lastLogin",

      header: "Last login",

      render: (row) => {
        if (!row?.lastLogin) {
          return <span className="text-slate-400">Never</span>;
        }

        return formatDateTime(row.lastLogin);
      },
    },

    {
      key: "createdAt",

      header: "Created",

      render: (row) => (row?.createdAt ? formatDate(row.createdAt) : "—"),
    },
  ];

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <>
      {/* ======================================================
          PAGE HEADER
      ======================================================= */}

      <PageHeader
        title="Users & Admins"
        description="Manage administrator accounts and their role-based access to the CMS."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            Add admin
          </Button>
        }
      />

      {/* ======================================================
          TABLE
      ======================================================= */}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={["name", "email", "role"]}
        searchPlaceholder="Search administrators…"
        filters={
          <Select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            placeholder="All roles"
            options={ROLE_OPTIONS}
            className="w-52"
          />
        }
        emptyTitle="No administrators found."
        emptyActionLabel="Add admin"
        onEmptyAction={openCreate}
        mobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-forest-900">{row?.name || "—"}</p>

              <StatusBadge status={getStatus(row)} />
            </div>

            <p className="text-xs text-slate-500">{row?.email || "—"}</p>

            <Badge tone="green">{getRoleLabel(row?.role)}</Badge>
          </div>
        )}
        rowActions={(row) => {
          const id = getId(row);

          const status = getStatus(row);

          return (
            <RowActions
              actions={[
                {
                  icon: Pencil,

                  label: "Edit",

                  onClick: () => openEdit(row),
                },

                {
                  icon: KeyRound,

                  label: resettingId === id ? "Resetting…" : "Reset password",

                  onClick: () => handleResetPassword(row),
                },

                {
                  icon: Power,

                  label: status === "active" ? "Disable" : "Enable",

                  onClick: () => handleToggleStatus(row),
                },

                {
                  icon: Trash2,

                  label: "Delete",

                  tone: "danger",

                  onClick: () => askDelete(row),
                },
              ]}
            />
          );
        }}
      />

      {/* ======================================================
          CREATE / EDIT MODAL
      ======================================================= */}

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={
          modal?.mode === "edit" ? "Edit administrator" : "Add administrator"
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

            <Button loading={form.submitting} onClick={save} icon={UserCog}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {/* --------------------------------------------------
              NAME
          --------------------------------------------------- */}

          <Input
            label="Full name"
            name="name"
            required
            value={form.values.name}
            onChange={form.handleChange}
            error={form.errors.name}
          />

          {/* --------------------------------------------------
              EMAIL
          --------------------------------------------------- */}

          <Input
            label="Email"
            name="email"
            type="email"
            required
            value={form.values.email}
            onChange={form.handleChange}
            error={form.errors.email}
          />

          {/* --------------------------------------------------
              PASSWORD — CREATE ONLY
          --------------------------------------------------- */}

          {modal?.mode === "create" && (
            <>
              <Input
                label="Password"
                name="password"
                type="password"
                required
                value={form.values.password}
                onChange={form.handleChange}
                error={form.errors.password}
                hint="Minimum 8 characters."
              />

              <div className="rounded-lg border border-dashed border-slate-200 bg-ivory/60 px-3 py-2 text-xs text-slate-500">
                Set the initial password for this administrator. They can use
                the password reset option later if needed.
              </div>
            </>
          )}

          {/* --------------------------------------------------
              EDIT PASSWORD INFO
          --------------------------------------------------- */}

          {modal?.mode === "edit" && (
            <div className="rounded-lg border border-dashed border-slate-200 bg-ivory/60 px-3 py-2 text-xs text-slate-500">
              Password is not changed while editing this account. Use
              <span className="font-medium text-slate-700">
                {" Reset password "}
              </span>
              from the administrator actions if the password needs to be
              changed.
            </div>
          )}

          {/* --------------------------------------------------
              ROLE + STATUS
          --------------------------------------------------- */}

          <FormGrid>
            <Select
              label="Role"
              name="role"
              value={form.values.role}
              onChange={form.handleChange}
              options={ROLE_OPTIONS}
            />

            <Select
              label="Status"
              name="status"
              value={form.values.status}
              onChange={form.handleChange}
              options={STATUS_OPTIONS}
            />
          </FormGrid>
        </div>
      </Modal>

      {/* ======================================================
          DELETE CONFIRMATION
      ======================================================= */}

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

export default Users;
