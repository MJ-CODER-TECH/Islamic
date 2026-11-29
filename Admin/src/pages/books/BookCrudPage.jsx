import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import RowActions from "../../components/common/RowActions";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import Modal from "../../components/modals/Modal";
import {
  Input,
  Textarea,
  Select,
  FormGrid,
} from "../../components/forms/FormControls";
import BookNav from "./BookNav";

import useResource from "../../hooks/useResource";
import { useToast } from "../../context/ToastContext";

const getRowId = (row) => row?.id || row?._id;

// Populated relation ({ _id, ... }) -> plain id string
const flatten = (value) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? value._id || value.id || ""
    : value;

/**
 * Config-driven CRUD page.
 *
 * props:
 *  title, singular, description
 *  service          - list/getById/create/update/remove/removeMany
 *  columns          - DataTable columns
 *  searchKeys
 *  emptyValues      - initial form values
 *  fields(ctx)      - returns field specs; ctx = { form, books, chapters }
 *  loadLookups      - async () => ({ books, chapters })  (optional)
 *  fileField        - { label, accept, upload(id, file) } (optional)
 *
 * field spec:
 *  { name, label, type: text|number|url|textarea|select|checkbox,
 *    required, hint, options, half }
 */
export default function BookCrudPage({
  title,
  singular,
  description,
  service,
  columns,
  searchKeys,
  emptyValues,
  fields,
  loadLookups,
  fileField,
}) {
  const { items, loading, error, refetch, remove, removeMany } =
    useResource(service);

  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyValues);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [lookups, setLookups] = useState({ books: [], chapters: [] });

  useEffect(() => {
    if (!loadLookups) return;

    loadLookups()
      .then((result) => setLookups({ books: [], chapters: [], ...result }))
      .catch(() => {});
  }, [loadLookups]);

  const specs = useMemo(
    () => fields({ form, ...lookups }),
    [fields, form, lookups],
  );

  const setField = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));

  // =========================================================
  // OPEN MODAL
  // =========================================================

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyValues });
    setFile(null);
    setOpen(true);
  };

  const openEdit = (row) => {
    const values = { ...emptyValues };

    Object.keys(emptyValues).forEach((key) => {
      if (row[key] !== undefined && row[key] !== null) {
        values[key] = flatten(row[key]);
      }
    });

    setEditingId(getRowId(row));
    setForm(values);
    setFile(null);
    setOpen(true);
  };

  // =========================================================
  // SAVE
  // =========================================================

  const handleSave = async () => {
    const missing = specs.find(
      (spec) =>
        spec.required &&
        (form[spec.name] === "" ||
          form[spec.name] === null ||
          form[spec.name] === undefined),
    );

    if (missing) {
      toast.error(`${missing.label} is required.`);
      return;
    }

    const payload = { ...form };

    specs.forEach((spec) => {
      if (spec.type === "number")
        payload[spec.name] = Number(payload[spec.name]) || 0;
    });

    // Empty optional relation must not be sent as "".
    specs.forEach((spec) => {
      if (spec.type === "select" && payload[spec.name] === "") {
        delete payload[spec.name];
      }
    });

    setSaving(true);

    try {
      let savedId = editingId;

      if (editingId) {
        await service.update(editingId, payload);
      } else {
        const response = await service.create(payload);
        const created = response?.data ?? response;
        savedId = getRowId(created);
      }

      if (file && fileField?.upload && savedId) {
        await fileField.upload(savedId, file);
      }

      toast.success(`${singular} saved successfully.`);
      setOpen(false);
      refetch();
    } catch (err) {
      toast.error(err?.message || `Unable to save ${singular.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // DELETE
  // =========================================================

  const handleDelete = (row) => {
    setConfirm({
      title: `Are you sure you want to delete this ${singular.toLowerCase()}?`,
      message: `“${row.title || row.name}” will be permanently deleted.`,
      onConfirm: async () => {
        try {
          await remove(getRowId(row));
          toast.success(`${singular} deleted successfully.`);
        } catch (err) {
          toast.error(
            err?.message || `Unable to delete ${singular.toLowerCase()}.`,
          );
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  const handleBulkDelete = (selectedIds, clear) => {
    if (!selectedIds?.length) return;

    setConfirm({
      title: `Delete selected ${title.toLowerCase()}?`,
      message: `${selectedIds.length} record(s) will be permanently deleted.`,
      onConfirm: async () => {
        try {
          await removeMany(selectedIds);
          clear();
          toast.success(
            `${selectedIds.length} record(s) deleted successfully.`,
          );
        } catch (err) {
          toast.error(err?.message || "Unable to delete selected records.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  // =========================================================
  // FIELD RENDERER
  // =========================================================

  const renderField = (spec) => {
    const common = {
      key: spec.name,
      label: spec.label,
      name: spec.name,
      required: spec.required,
      hint: spec.hint,
    };

    if (spec.type === "textarea") {
      return (
        <Textarea
          {...common}
          value={form[spec.name] ?? ""}
          onChange={(e) => setField(spec.name, e.target.value)}
        />
      );
    }

    if (spec.type === "select") {
      return (
        <Select
          {...common}
          value={form[spec.name] ?? ""}
          onChange={(e) => setField(spec.name, e.target.value)}
          placeholder={spec.placeholder || "Select"}
          options={spec.options || []}
        />
      );
    }

    if (spec.type === "checkbox") {
      return (
        <label
          key={spec.name}
          className="flex items-center gap-3 text-sm text-slate-700"
        >
          <input
            type="checkbox"
            checked={Boolean(form[spec.name])}
            onChange={(e) => setField(spec.name, e.target.checked)}
          />
          {spec.label}
        </label>
      );
    }

    return (
      <Input
        {...common}
        type={spec.type || "text"}
        value={form[spec.name] ?? ""}
        onChange={(e) => setField(spec.name, e.target.value)}
      />
    );
  };

  const halves = specs.filter((s) => s.half);
  const fulls = specs.filter((s) => !s.half);

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button icon={Plus} onClick={openCreate}>
            Add {singular.toLowerCase()}
          </Button>
        }
      />

      <BookNav />

      <DataTable
        columns={columns}
        rows={items}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={searchKeys}
        searchPlaceholder={`Search ${title.toLowerCase()}…`}
        selectable
        onBulkDelete={handleBulkDelete}
        emptyTitle={`No ${title.toLowerCase()} found.`}
        emptyDescription={`Add your first ${singular.toLowerCase()} to get started.`}
        emptyActionLabel={`Add ${singular.toLowerCase()}`}
        onEmptyAction={openCreate}
        rowActions={(row) => (
          <RowActions
            actions={[
              { icon: Pencil, label: "Edit", onClick: () => openEdit(row) },
              {
                icon: Trash2,
                label: "Delete",
                tone: "danger",
                onClick: () => handleDelete(row),
              },
            ]}
          />
        )}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`${editingId ? "Edit" : "Add"} ${singular.toLowerCase()}`}
        size="md"
      >
        <div className="space-y-4">
          {fulls.map(renderField)}

          {halves.length > 0 && <FormGrid>{halves.map(renderField)}</FormGrid>}

          {fileField && (
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700">
                {fileField.label}
              </p>

              <input
                type="file"
                accept={fileField.accept}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button loading={saving} onClick={handleSave}>
              {editingId ? "Update" : "Create"}
            </Button>
          </div>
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
