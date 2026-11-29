import { useState } from "react";
import {
  ExternalLink,
  FileText,
  Plus,
  Power,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import FileUpload from "../../components/upload/FileUpload";

import {
  Input,
  Textarea,
  FormGrid,
  Toggle,
} from "../../components/forms/FormControls";

import { StatusBadge } from "../../components/common/Badge";
import { EmptyState, LoadingState } from "../../components/common/States";

import RowActions from "../../components/common/RowActions";
import useResource from "../../hooks/useResource";
import quranService from "../../services/quranService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { formatBytes, formatDate } from "../../utils/format";
import { required } from "../../utils/validators";

const pdfResource = {
  list: () => quranService.listPdfs(),

  create: (payload) => quranService.createPdf(payload),

  update: (id, payload) => quranService.updatePdf(id, payload),

  remove: (id) => quranService.deletePdf(id),

  removeMany: async (ids) =>
    Promise.all(ids.map((id) => quranService.deletePdf(id))),
};

const empty = {
  title: "",
  description: "",
  version: "1.0.0",
  isActive: false,
};

export function QuranPdf() {
  const { items, loading, error, refetch, create, update, remove } =
    useResource(pdfResource);

  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const toast = useToast();

  const form = useForm(empty, {
    title: [required],
    version: [required],
  });

  const openModal = (record = null) => {
    form.reset(
      record
        ? {
            title: record.title || "",
            description: record.description || "",
            version: record.version || "1.0.0",
            isActive: Boolean(record.isActive),
          }
        : empty,
    );

    setSelectedFile(null);
    setUploadProgress(0);

    setModal({
      mode: record ? "edit" : "create",
      id: record?.id,
      record,
    });
  };

  const closeModal = () => {
    if (saving) return;

    setModal(null);
    setSelectedFile(null);
    setUploadProgress(0);
  };

  const save = form.handleSubmit(async (values) => {
    try {
      setSaving(true);
      setUploadProgress(0);

      /*
       * CREATE
       *
       * A new PDF must have an actual uploaded file because
       * backend QuranPdf.fileUrl is required.
       */
      if (modal.mode === "create") {
        if (!selectedFile) {
          toast.error("Please select a Quran PDF file.");
          return;
        }

        // 1. Upload actual PDF binary
        const uploaded = await quranService.uploadPdf(
          selectedFile,
          setUploadProgress,
        );

        // 2. Save uploaded file metadata in QuranPdf collection
        await create({
          title: values.title,
          description: values.description,
          version: values.version,

          fileUrl: uploaded.url,
          fileSize: uploaded.size,
          mimeType: uploaded.mimeType || "application/pdf",
          checksum: uploaded.checksum,
          storageKey: uploaded.key,

          isActive: Boolean(values.isActive),
        });

        toast.success("Quran PDF uploaded successfully.");
      } else {

      /*
       * EDIT
       *
       * If no new file is selected, only metadata/status is updated.
       *
       * If a new file is selected, upload the replacement first and
       * then update the existing QuranPdf record.
       */
        const payload = {
          title: values.title,
          description: values.description,
          version: values.version,
          isActive: Boolean(values.isActive),
        };

        if (selectedFile) {
          const uploaded = await quranService.uploadPdf(
            selectedFile,
            setUploadProgress,
          );

          payload.fileUrl = uploaded.url;
          payload.fileSize = uploaded.size;
          payload.mimeType = uploaded.mimeType || "application/pdf";
          payload.checksum = uploaded.checksum;
          payload.storageKey = uploaded.key;
        }

        await update(modal.id, payload);

        toast.success(
          selectedFile
            ? "Quran PDF replaced successfully."
            : "Quran PDF updated successfully.",
        );
      }

      setModal(null);
      setSelectedFile(null);
      setUploadProgress(0);
    } catch (err) {
      toast.error(err?.message || "Failed to save Quran PDF.");
    } finally {
      setSaving(false);
    }
  });

  const togglePdf = async (pdf) => {
    try {
      await update(pdf.id, {
        isActive: !pdf.isActive,
      });

      toast.success(
        pdf.isActive ? "Quran PDF disabled." : "Quran PDF enabled.",
      );

      await refetch();
    } catch (err) {
      toast.error(err?.message || "Failed to update PDF status.");
    }
  };

  const deletePdf = (pdf) => {
    setConfirm({
      title: "Delete this Quran PDF?",
      message: `“${pdf.title}” will be permanently removed from the CMS record.`,
      onConfirm: async () => {
        try {
          await remove(pdf.id);
          toast.success("Quran PDF deleted.");
          await refetch();
        } catch (err) {
          toast.error(err?.message || "Failed to delete Quran PDF.");
        }
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Quran PDF Management"
        description="Manage the approved Quran PDF separately from the structured Surah and Ayah content."
        actions={
          <Button icon={Plus} onClick={() => openModal()}>
            Upload PDF
          </Button>
        }
      />

      {loading ? (
        <LoadingState label="Loading Quran PDFs…" />
      ) : error ? (
        <Card>
          <CardBody>
            <p className="text-sm text-red-600">{error}</p>

            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={refetch}
            >
              Retry
            </Button>
          </CardBody>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No Quran PDF uploaded."
            description="Upload the approved Quran PDF so the website and mobile application can consume it."
            actionLabel="Upload PDF"
            onAction={() => openModal()}
            icon={FileText}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((pdf) => (
            <Card key={pdf.id}>
              <CardHeader
                icon={FileText}
                title={pdf.title}
                description={`Version ${pdf.version} · uploaded ${formatDate(
                  pdf.createdAt,
                )}`}
                actions={
                  <RowActions
                    actions={[
                      {
                        icon: RefreshCw,
                        label: "Replace / edit",
                        onClick: () => openModal(pdf),
                      },

                      {
                        icon: Power,
                        label: pdf.isActive ? "Disable" : "Enable",
                        onClick: () => togglePdf(pdf),
                      },

                      ...(pdf.fileUrl
                        ? [
                            {
                              icon: ExternalLink,
                              label: "Open PDF",
                              onClick: () =>
                                window.open(
                                  pdf.fileUrl,
                                  "_blank",
                                  "noopener,noreferrer",
                                ),
                            },
                          ]
                        : []),

                      {
                        icon: Trash2,
                        label: "Delete",
                        tone: "danger",
                        onClick: () => deletePdf(pdf),
                      },
                    ]}
                  />
                }
              />

              <CardBody className="space-y-3">
                {pdf.description && (
                  <p className="text-sm text-slate-600">{pdf.description}</p>
                )}

                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-400">File</dt>

                    <dd className="truncate font-medium text-forest-900">
                      {pdf.storageKey ? pdf.storageKey.split("/").pop() : "PDF"}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-400">Size</dt>

                    <dd className="font-medium text-forest-900">
                      {formatBytes(pdf.fileSize)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-400">Status</dt>

                    <dd>
                      <StatusBadge
                        status={pdf.isActive ? "published" : "disabled"}
                      />
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-400">Public access</dt>

                    <dd>
                      <StatusBadge
                        status={pdf.fileUrl ? "enabled" : "disabled"}
                      />
                    </dd>
                  </div>
                </dl>

                {pdf.checksum && (
                  <div>
                    <p className="text-xs text-slate-400">SHA-256 checksum</p>

                    <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                      {pdf.checksum}
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={modal?.mode === "edit" ? "Update Quran PDF" : "Upload Quran PDF"}
        description="PDF documents only. Maximum 100 MB."
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>

            <Button icon={Save} loading={saving} onClick={save}>
              {modal?.mode === "edit" ? "Save Changes" : "Upload & Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="PDF title"
            name="title"
            required
            value={form.values.title}
            onChange={form.handleChange}
            error={form.errors.title}
          />

          <Textarea
            label="Description"
            name="description"
            value={form.values.description}
            onChange={form.handleChange}
          />

          <FormGrid>
            <Input
              label="Version"
              name="version"
              required
              value={form.values.version}
              onChange={form.handleChange}
              error={form.errors.version}
            />
          </FormGrid>

          <FileUpload
            label={
              modal?.mode === "edit"
                ? "Replace PDF file (optional)"
                : "PDF file"
            }
            type="pdf"
            maxSizeMb={100}
            onChange={(file) => {
              setSelectedFile(file || null);
              setUploadProgress(0);
            }}
          />

          {selectedFile && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {selectedFile.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {formatBytes(selectedFile.size)}
                  </p>
                </div>

                {uploadProgress > 0 && uploadProgress < 100 && (
                  <span className="text-xs font-medium text-slate-600">
                    {uploadProgress}%
                  </span>
                )}
              </div>

              {uploadProgress > 0 && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-forest-700 transition-all"
                    style={{
                      width: `${uploadProgress}%`,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          <Toggle
            label="Make this the active Quran PDF"
            description="Only the active Quran PDF is returned by the public/mobile Quran PDF endpoint."
            checked={Boolean(form.values.isActive)}
            onChange={(value) => form.setValue("isActive", value)}
          />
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

export default QuranPdf;
