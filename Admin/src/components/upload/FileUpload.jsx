import { useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  Music2,
  Video,
  Image as ImageIcon,
  Trash2,
  RefreshCw,
} from "lucide-react";

import Button from "../common/Button";
import { Field } from "../forms/FormControls";
import { formatBytes } from "../../utils/format";
import { cn } from "../../utils/cn";

const ACCEPTS = {
  image: {
    accept: "image/*",
    icon: ImageIcon,
    label: "PNG, JPG, WEBP",
  },

  pdf: {
    accept: "application/pdf",
    icon: FileText,
    label: "PDF document",
  },

  audio: {
    accept: "audio/*",
    icon: Music2,
    label: "MP3, WAV, M4A",
  },

  video: {
    accept: "video/*",
    icon: Video,
    label: "MP4, WEBM",
  },

  any: {
    accept: "*/*",
    icon: UploadCloud,
    label: "Any file",
  },
};

/**
 * Reusable file picker / selector.
 *
 * IMPORTANT:
 * This component DOES NOT upload files to the backend.
 *
 * It only:
 * - validates selected files
 * - handles drag & drop
 * - stores selected File objects
 * - returns selected files through onChange
 *
 * The parent component is responsible for the actual upload.
 *
 * Example:
 *
 * <FileUpload
 *   type="pdf"
 *   onChange={(file) => setSelectedFile(file)}
 * />
 *
 * Then the parent can upload the file using its own service:
 *
 * await quranService.uploadPdf(file);
 */
export function FileUpload({
  label,
  type = "image",
  maxSizeMb = 25,
  value,
  onChange,
  multiple = false,
  hint,
  error: externalError,
}) {
  const inputRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  /*
   * Keep actual browser File objects here.
   *
   * This is intentional.
   * The file is NOT uploaded when selected.
   */
  const [files, setFiles] = useState(() => {
    if (!value) return [];

    return Array.isArray(value) ? value : [value];
  });

  const config = ACCEPTS[type] || ACCEPTS.any;
  const Icon = config.icon;

  /**
   * Validate one file before passing it to the parent.
   */
  const validateFile = (file) => {
    if (!file) {
      return "Invalid file.";
    }

    /*
     * File type validation.
     *
     * PDF:
     * application/pdf
     *
     * Image:
     * image/*
     *
     * Audio:
     * audio/*
     *
     * Video:
     * video/*
     */
    if (type !== "any") {
      const group = type === "pdf" ? "application/pdf" : `${type}/`;

      const fileType = String(file.type || "").toLowerCase();

      if (!fileType.startsWith(group) && fileType !== group) {
        return `Invalid file type. Expected ${config.label}.`;
      }
    }

    /*
     * File size validation.
     */
    if (file.size > maxSizeMb * 1024 * 1024) {
      return `File is too large. Maximum ${maxSizeMb} MB.`;
    }

    return "";
  };

  /**
   * Handle files selected through:
   * - file picker
   * - drag & drop
   */
  const handleFiles = (list) => {
    const selected = Array.from(list || []);

    if (!selected.length) {
      return;
    }

    setError("");

    const accepted = [];

    for (const file of selected) {
      const message = validateFile(file);

      if (message) {
        setError(message);
        return;
      }

      accepted.push(file);
    }

    /*
     * Multiple mode:
     * append selected files.
     *
     * Single mode:
     * keep only the latest selected file.
     */
    const next = multiple ? [...files, ...accepted] : accepted.slice(0, 1);

    setFiles(next);

    /*
     * Return actual File object(s) to parent.
     *
     * QuranPdf.jsx receives:
     *
     * File
     *
     * instead of an uploaded media object.
     */
    onChange?.(multiple ? next : next[0] || null);
  };

  /**
   * Remove selected file.
   */
  const removeAt = (index) => {
    const next = files.filter((_, i) => i !== index);

    setFiles(next);

    onChange?.(multiple ? next : null);
  };

  /**
   * Open native file picker.
   */
  const openFilePicker = () => {
    inputRef.current?.click();
  };

  /**
   * Handle drag enter / over.
   */
  const handleDragOver = (event) => {
    event.preventDefault();
    setDragging(true);
  };

  /**
   * Handle drag leave.
   */
  const handleDragLeave = () => {
    setDragging(false);
  };

  /**
   * Handle dropped files.
   */
  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    handleFiles(event.dataTransfer.files);
  };

  /**
   * Handle native file input.
   */
  const handleInputChange = (event) => {
    handleFiles(event.target.files);

    /*
     * Reset input value so selecting the same
     * file again still triggers onChange.
     */
    event.target.value = "";
  };

  return (
    <Field label={label} error={externalError || error} hint={hint}>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "rounded-xl border-2 border-dashed px-4 py-6 text-center transition",

          dragging
            ? "border-emerald-deep bg-emerald-50"
            : "border-slate-200 bg-ivory/40",
        )}
      >
        {/* Hidden native file input */}
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={config.accept}
          multiple={multiple}
          onChange={handleInputChange}
          aria-label={label || "Choose file"}
        />

        {/* Upload icon */}
        <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-deep shadow-sm">
          <Icon size={18} aria-hidden="true" />
        </span>

        {/* Main text */}
        <p className="text-sm font-medium text-forest-900">
          Drag & drop {multiple ? "files" : "a file"} here
        </p>

        {/* Accepted file information */}
        <p className="mt-0.5 text-xs text-slate-500">
          {config.label} · up to {maxSizeMb} MB
        </p>

        {/* File picker button */}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="mt-3"
          onClick={openFilePicker}
          icon={UploadCloud}
        >
          Choose file
        </Button>
      </div>

      {/* Selected files */}
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified || index}-${index}`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              {/* Image preview */}
              {type === "image" &&
              file instanceof File &&
              file.type?.startsWith("image/") ? (
                <img
                  src={URL.createObjectURL(file)}
                  alt=""
                  className="h-10 w-10 rounded object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded bg-emerald-50 text-emerald-deep">
                  <Icon size={16} aria-hidden="true" />
                </span>
              )}

              {/* File information */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-forest-900">
                  {file.name}
                </p>

                <p className="text-xs text-slate-500">
                  {formatBytes(file.size)}
                </p>
              </div>

              {/* Replace */}
              {!multiple && (
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="rounded p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-emerald-deep"
                  aria-label="Replace file"
                  title="Replace"
                >
                  <RefreshCw size={15} />
                </button>
              )}

              {/* Remove */}
              <button
                type="button"
                onClick={() => removeAt(index)}
                className="rounded p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Remove file"
                title="Remove"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

export default FileUpload;
