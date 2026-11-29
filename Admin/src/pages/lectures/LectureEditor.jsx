import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Send,
  UploadCloud,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";

import Card, {
  CardBody,
  CardHeader,
} from "../../components/common/Card";

import Button from "../../components/common/Button";

import FileUpload from "../../components/upload/FileUpload";

import AudioPlayer from "../../components/lectures/AudioPlayer";

import PublishingPanel from "../../components/content/PublishingPanel";

import {
  Input,
  Textarea,
  Select,
  TagInput,
  FormGrid,
} from "../../components/forms/FormControls";

import { LoadingState } from "../../components/common/States";

import lectureService from "../../services/lectureService";

import { upload } from "../../services/api";

import { useForm } from "../../hooks/useForm";

import { useToast } from "../../context/ToastContext";

import { required } from "../../utils/validators";

import { LANGUAGES } from "../../utils/constants";

const CATEGORIES = [
  "General",
  "Tafseer",
  "Hadith",
  "Akhlaq",
  "Fiqh",
  "Youth",
  "Seerah",
];

const empty = {
  title: "",
  speaker: "",
  description: "",
  category: "General",
  language: "Urdu",
  duration: 0,
  tags: [],
  status: "draft",
  featured: false,
  publishedAt: "",
  channels: ["website", "app"],

  // Backend fields
  audioUrl: null,
  thumbnail: null,

  // Local-only browser File objects
  audioFile: null,
  thumbnailFile: null,
};

const getId = (item) => item?.id || item?._id;

const unwrapData = (response) => {
  return response?.data ?? response;
};

/**
 * Upload one file to:
 *
 * /api/v1/admin/uploads/audio
 * /api/v1/admin/uploads/image
 *
 * Backend response:
 * {
 *   success: true,
 *   data: {
 *     url: "...",
 *     key: "...",
 *     provider: "...",
 *     ...
 *   }
 * }
 */
const uploadFile = async (file, kind) => {
  if (!(file instanceof File)) {
    return null;
  }

  const formData = new FormData();

  formData.append("file", file);

  const response = await upload(
    `/admin/uploads/${kind}`,
    formData
  );

  const data = unwrapData(response);

  if (!data?.url) {
    throw new Error(
      `${kind === "audio" ? "Audio" : "Image"} upload succeeded but no URL was returned.`
    );
  }

  return data;
};

export function LectureEditor() {
  const { id } = useParams();

  const isNew = !id || id === "new";

  const navigate = useNavigate();

  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);

  const [uploading, setUploading] = useState(false);

  /**
   * IMPORTANT:
   *
   * This contains only the temporary browser Object URL.
   *
   * It is NOT saved to MongoDB.
   */
  const [audioPreviewUrl, setAudioPreviewUrl] =
    useState(null);

  const form = useForm(empty, {
    title: [required],
    speaker: [required],
  });

  // =========================================================
  // LOAD EXISTING LECTURE
  // =========================================================

  useEffect(() => {
    if (isNew) {
      form.setValues({
        ...empty,
      });

      return;
    }

    let active = true;

    setLoading(true);

    lectureService
      .getById(id)
      .then((response) => {
        if (!active) return;

        const lecture = unwrapData(response);

        if (!lecture) {
          toast.error("Lecture not found.");

          navigate("/lectures");

          return;
        }

        form.setValues({
          ...empty,

          ...lecture,

          description:
            lecture.description ||
            lecture.shortDescription ||
            "",

          publishedAt:
            lecture.publishedAt ||
            lecture.publishDate ||
            "",

          audioUrl:
            lecture.audioUrl ||
            null,

          thumbnail:
            lecture.thumbnail ||
            lecture.thumbnailUrl ||
            null,

          tags: Array.isArray(lecture.tags)
            ? lecture.tags
            : [],

          channels: Array.isArray(
            lecture.channels
          )
            ? lecture.channels
            : ["website", "app"],

          // Existing backend URL is NOT a browser File.
          audioFile: null,

          thumbnailFile: null,
        });
      })
      .catch((error) => {
        if (!active) return;

        toast.error(
          error?.message ||
            "Unable to load lecture."
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  // =========================================================
  // AUDIO OBJECT URL
  // =========================================================
  //
  // IMPORTANT:
  //
  // NEVER call URL.createObjectURL() directly inside JSX.
  //
  // We create one Object URL when the selected File changes.
  //
  // When the File changes or component unmounts,
  // React calls the cleanup function and releases the URL.
  // =========================================================

  useEffect(() => {
    const file = form.values.audioFile;

    // No local file selected.
    if (!(file instanceof File)) {
      setAudioPreviewUrl(null);

      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);

    setAudioPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [form.values.audioFile]);

  // =========================================================
  // PREPARE UPLOAD PAYLOAD
  // =========================================================

  const prepareUploadPayload = async (
    values
  ) => {
    let audioUrl = values.audioUrl || null;

    let thumbnail = values.thumbnail || null;

    // -------------------------------------------------------
    // AUDIO
    // -------------------------------------------------------

    if (values.audioFile instanceof File) {
      const audio = await uploadFile(
        values.audioFile,
        "audio"
      );

      audioUrl = audio.url;

      /**
       * The current backend UploadService does not
       * return duration.
       *
       * So we keep the manually entered duration.
       */
    }

    // -------------------------------------------------------
    // THUMBNAIL
    // -------------------------------------------------------

    if (
      values.thumbnailFile instanceof File
    ) {
      const image = await uploadFile(
        values.thumbnailFile,
        "image"
      );

      thumbnail = image.url;
    }

    /**
     * Remove browser-only File objects.
     *
     * These must NOT be sent to the JSON lecture API.
     */
    const {
      audioFile,
      thumbnailFile,
      ...backendPayload
    } = values;

    return {
      ...backendPayload,

      audioUrl,

      thumbnail,
    };
  };

  // =========================================================
  // SAVE / UPDATE LECTURE
  // =========================================================

  const persist = async (values) => {
    setUploading(true);

    try {
      const payload =
        await prepareUploadPayload({
          ...values,
        });

      // -----------------------------------------------------
      // CREATE
      // -----------------------------------------------------

      if (isNew) {
        const response =
          await lectureService.create(
            payload
          );

        const created =
          unwrapData(response);

        const createdId = getId(created);

        if (!createdId) {
          throw new Error(
            "Lecture was created but no lecture ID was returned."
          );
        }

        navigate(
          `/lectures/${createdId}`,
          {
            replace: true,
          }
        );

        return created;
      }

      // -----------------------------------------------------
      // UPDATE
      // -----------------------------------------------------

      const response =
        await lectureService.update(
          id,
          payload
        );

      return unwrapData(response);
    } finally {
      setUploading(false);
    }
  };

  // =========================================================
  // SAVE DRAFT
  // =========================================================

  const save = form.handleSubmit(
    async (values) => {
      try {
        await persist(values);

        toast.success(
          "Lecture saved successfully."
        );
      } catch (error) {
        toast.error(
          error?.message ||
            "Unable to save lecture."
        );
      }
    }
  );

  // =========================================================
  // PUBLISH
  // =========================================================

  const publish = form.handleSubmit(
    async (values) => {
      try {
        const publishedAt =
          values.publishedAt ||
          new Date().toISOString();

        const payload = {
          ...values,

          status: "published",

          publishedAt,
        };

        form.setValues(payload);

        await persist(payload);

        toast.success(
          "Lecture published successfully."
        );
      } catch (error) {
        toast.error(
          error?.message ||
            "Unable to publish lecture."
        );
      }
    }
  );

  // =========================================================
  // AUDIO FILE CHANGE
  // =========================================================

  const handleAudioChange = (
    file
  ) => {
    if (!(file instanceof File)) {
      form.setValues((current) => ({
        ...current,

        audioFile: null,
      }));

      return;
    }

    form.setValues((current) => ({
      ...current,

      audioFile: file,

      /**
       * Clear old backend URL because a new local
       * audio file has been selected.
       *
       * On Save, the new file will be uploaded and
       * its returned URL will become audioUrl.
       */
      audioUrl: null,
    }));
  };

  // =========================================================
  // THUMBNAIL FILE CHANGE
  // =========================================================

  const handleThumbnailChange = (
    file
  ) => {
    if (!(file instanceof File)) {
      form.setValues((current) => ({
        ...current,

        thumbnailFile: null,
      }));

      return;
    }

    form.setValues((current) => ({
      ...current,

      thumbnailFile: file,

      /**
       * Clear old backend thumbnail URL because
       * a new image has been selected.
       */
      thumbnail: null,
    }));
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <LoadingState label="Loading lecture…" />
    );
  }

  // =========================================================
  // UI
  // =========================================================

  return (
    <>
      <PageHeader
        title={
          isNew
            ? "Add Lecture"
            : "Edit Lecture"
        }
        description="Upload the lecture audio and thumbnail once. The stored URLs are used by the website and mobile application."
        actions={
          <>
            <Button
              variant="secondary"
              icon={ArrowLeft}
              onClick={() =>
                navigate("/lectures")
              }
              disabled={uploading}
            >
              Back
            </Button>

            <Button
              variant="secondary"
              icon={Save}
              loading={
                form.submitting ||
                uploading
              }
              onClick={save}
              disabled={uploading}
            >
              Save draft
            </Button>

            <Button
              icon={Send}
              loading={
                form.submitting ||
                uploading
              }
              onClick={publish}
              disabled={uploading}
            >
              Publish
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* ===================================================
            MAIN COLUMN
        ==================================================== */}

        <div className="space-y-4 lg:col-span-2">
          {/* =================================================
              LECTURE DETAILS
          ================================================== */}

          <Card>
            <CardHeader title="Lecture details" />

            <CardBody className="space-y-4">
              <Input
                label="Lecture title"
                name="title"
                required
                value={
                  form.values.title
                }
                onChange={
                  form.handleChange
                }
                error={
                  form.errors.title
                }
              />

              <FormGrid>
                <Input
                  label="Speaker"
                  name="speaker"
                  required
                  value={
                    form.values.speaker
                  }
                  onChange={
                    form.handleChange
                  }
                  error={
                    form.errors.speaker
                  }
                  hint="Use a placeholder until real speaker data is confirmed."
                />

                <Select
                  label="Category"
                  name="category"
                  value={
                    form.values.category
                  }
                  onChange={
                    form.handleChange
                  }
                  options={
                    CATEGORIES
                  }
                />
              </FormGrid>

              <Textarea
                label="Description"
                name="description"
                value={
                  form.values.description
                }
                onChange={
                  form.handleChange
                }
              />

              <FormGrid>
                <Select
                  label="Language"
                  name="language"
                  value={
                    form.values.language
                  }
                  onChange={
                    form.handleChange
                  }
                  options={
                    LANGUAGES
                  }
                />

                <Input
                  label="Duration (seconds)"
                  name="duration"
                  type="number"
                  value={
                    form.values.duration
                  }
                  onChange={
                    form.handleChange
                  }
                  hint="Duration is stored in seconds."
                />
              </FormGrid>

              <TagInput
                label="Tags"
                value={
                  form.values.tags || []
                }
                onChange={(value) =>
                  form.setValue(
                    "tags",
                    value
                  )
                }
              />
            </CardBody>
          </Card>

          {/* =================================================
              AUDIO
          ================================================== */}

          <Card>
            <CardHeader
              title="Audio file"
              description="Upload MP3, M4A or WAV. The file is uploaded to the backend before the lecture is saved."
            />

            <CardBody className="space-y-4">
              <FileUpload
                type="audio"
                maxSizeMb={120}
                onChange={
                  handleAudioChange
                }
              />

              {/* ---------------------------------------------
                  Audio preview
                 --------------------------------------------- */}

              <AudioPlayer
                src={
                  audioPreviewUrl ||
                  form.values.audioUrl ||
                  null
                }
                title={
                  form.values.audioFile
                    ?.name ||
                  "Lecture audio"
                }
                fallbackDuration={
                  Number(
                    form.values.duration
                  ) || 0
                }
              />

              {/* ---------------------------------------------
                  Existing backend audio URL
                 --------------------------------------------- */}

              {form.values.audioUrl && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Current audio URL
                  </p>

                  <p className="mt-1 break-all text-xs text-slate-600">
                    {
                      form.values.audioUrl
                    }
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          {/* =================================================
              UPLOAD STATUS
          ================================================== */}

          {uploading && (
            <Card>
              <CardBody>
                <div className="flex items-center gap-3">
                  <UploadCloud
                    size={20}
                    className="text-emerald-600"
                  />

                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      Uploading files…
                    </p>

                    <p className="text-xs text-slate-500">
                      Please wait until the upload and lecture save are complete.
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}
        </div>

        {/* ===================================================
            SIDEBAR
        ==================================================== */}

        <div className="space-y-4">
          {/* =================================================
              PUBLISHING
          ================================================== */}

          <PublishingPanel
            status={
              form.values.status
            }
            onStatusChange={(value) =>
              form.setValue(
                "status",
                value
              )
            }
            publishDate={
              form.values.publishedAt
            }
            onPublishDateChange={(
              value
            ) =>
              form.setValue(
                "publishedAt",
                value
              )
            }
            featured={
              form.values.featured
            }
            onFeaturedChange={(value) =>
              form.setValue(
                "featured",
                value
              )
            }
            channels={
              form.values.channels ||
              []
            }
            onChannelsChange={(
              value
            ) =>
              form.setValue(
                "channels",
                value
              )
            }
          />

          {/* =================================================
              THUMBNAIL
          ================================================== */}

          <Card>
            <CardHeader
              title="Thumbnail"
              description="Upload JPG, JPEG, PNG or WebP."
            />

            <CardBody className="space-y-3">
              <FileUpload
                type="image"
                maxSizeMb={5}
                onChange={
                  handleThumbnailChange
                }
              />

              {/* ---------------------------------------------
                  Existing thumbnail preview
                 --------------------------------------------- */}

              {form.values.thumbnail && (
                <div className="overflow-hidden rounded-lg border border-slate-200">
                  <img
                    src={
                      form.values.thumbnail
                    }
                    alt="Lecture thumbnail"
                    className="aspect-video w-full object-cover"
                  />
                </div>
              )}

              {/* ---------------------------------------------
                  Existing thumbnail URL
                 --------------------------------------------- */}

              {form.values.thumbnail && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Current thumbnail URL
                  </p>

                  <p className="mt-1 break-all text-xs text-slate-600">
                    {
                      form.values.thumbnail
                    }
                  </p>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

export default LectureEditor;
