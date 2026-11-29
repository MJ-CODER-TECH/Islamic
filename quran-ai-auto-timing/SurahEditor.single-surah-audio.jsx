import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Pencil,
  UploadCloud,
  X,
  Play,
  Sparkles,
  WandSparkles,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";

import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";

import Button from "../../components/common/Button";

import {
  Input,
  Select,
  Textarea,
  FormGrid,
} from "../../components/forms/FormControls";

import Modal from "../../components/modals/Modal";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import RowActions from "../../components/common/RowActions";
import { StatusBadge } from "../../components/common/Badge";
import { EmptyState, LoadingState } from "../../components/common/States";

import quranService from "../../services/quranService";
import { upload } from "../../services/api";

import { useToast } from "../../context/ToastContext";
import { useForm } from "../../hooks/useForm";
import { required } from "../../utils/validators";

// =========================================================
// Surah validation
// =========================================================

const schema = {
  number: [required],
  arabicName: [required],
  transliteration: [required],
  englishName: [required],
};

// =========================================================
// Empty Surah
// =========================================================

const emptySurah = {
  number: "",
  arabicName: "",
  transliteration: "",
  englishName: "",
  revelationType: "Meccan",
  totalAyahs: "",
  status: "draft",

  // One complete audio file for the entire Surah.
  audio: {
    url: null,
    storageKey: null,
    duration: null,
    reciter: null,
  },

  // Local-only selected Surah audio file.
  audioFile: null,
};

// =========================================================
// Empty Ayah
// =========================================================

const emptyAyah = {
  number: "",
  arabic: "",
  translation: "",
  transliteration: "",
  status: "draft",

  // Single-Surah audio timing
  startTime: 0,
  endTime: 0,
  words: [],
};

// =========================================================
// Helpers
// =========================================================

const unwrapData = (response) => {
  return response?.data ?? response;
};

const getId = (item) => {
  return item?.id || item?._id;
};

const normalizeAyah = (ayah) => {
  if (!ayah) return null;

  return {
    ...ayah,

    id: getId(ayah),

    number: ayah.number ?? ayah.ayahNumber ?? "",

    arabic: ayah.arabic ?? ayah.arabicText ?? "",

    translation: ayah.translation ?? "",

    transliteration: ayah.transliteration ?? "",

    startTime: Number(ayah.startTime) || 0,

    endTime: Number(ayah.endTime) || 0,

    status: ayah.status || "draft",

    words: Array.isArray(ayah.words) ? ayah.words : [],
  };
};

// =========================================================
// Audio metadata
// =========================================================

const getAudioDuration = (file) => {
  return new Promise((resolve) => {
    if (!file) {
      resolve(0);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    audio.preload = "metadata";

    audio.onloadedmetadata = () => {
      const duration = Number(audio.duration);

      cleanup();

      resolve(Number.isFinite(duration) ? Number(duration.toFixed(3)) : 0);
    };

    audio.onerror = () => {
      cleanup();
      resolve(0);
    };

    audio.src = objectUrl;
  });
};

// =========================================================
// Surah audio helpers
// =========================================================

const normalizeSurahAudio = (audio) => {
  if (!audio) {
    return {
      url: null,
      storageKey: null,
      duration: null,
      reciter: null,
    };
  }

  return {
    url: audio.url || null,
    storageKey: audio.storageKey || audio.key || null,
    duration:
      audio.duration !== undefined && audio.duration !== null
        ? Number(audio.duration) || 0
        : null,
    reciter: audio.reciter || null,
  };
};

;

const uploadSurahAudio = async (file) => {
  if (!file) {
    return null;
  }

  const formData = new FormData();

  formData.append("file", file);

  const response = await upload(
    "/admin/uploads/audio",
    formData,
  );

  const data = unwrapData(response);

  if (!data?.url) {
    throw new Error(
      "Audio upload succeeded but no audio URL was returned.",
    );
  }

  return data;
};

// =========================================================
// Component
// =========================================================

export function SurahEditor() {
  const { id } = useParams();

  const isNew = id === "new";

  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);

  const [ayahs, setAyahs] = useState([]);

  const [ayahModal, setAyahModal] = useState(null);

  const [confirm, setConfirm] = useState(null);

  const [uploadingAudio, setUploadingAudio] = useState(false);

  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");

  const [autoTimingLoading, setAutoTimingLoading] = useState(false);

  const [autoTimingPreview, setAutoTimingPreview] = useState(null);

  // ---------------------------------------------------------
  // Forms
  // ---------------------------------------------------------

  const form = useForm(emptySurah, schema);

  const ayahForm = useForm(emptyAyah, {
    number: [required],
    arabic: [required],
  });

  // =========================================================
  // Load Surah + Ayahs
  // =========================================================

  useEffect(() => {
    if (isNew) {
      form.setValues(emptySurah);
      setAyahs([]);
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);

    Promise.all([quranService.getSurah(id), quranService.listAyahs(id)])
      .then(([surah, list]) => {
        if (!active) return;

        if (surah) {
          form.setValues({
            ...emptySurah,
            ...surah,

            revelationType:
              surah.revelationType ||
              surah.revelation ||
              "Meccan",

            totalAyahs:
              surah.totalAyahs ??
              surah.ayahCount ??
              "",

            audio: normalizeSurahAudio(
              surah.audio,
            ),

            audioFile: null,
          });
        }

        const normalized = Array.isArray(list)
          ? list.map(normalizeAyah).filter(Boolean)
          : [];

        setAyahs(normalized);
      })
      .catch((error) => {
        if (!active) return;

        toast.error(error?.message || "Unable to load Surah.");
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
  // Surah Save
  // =========================================================

  const submit = form.handleSubmit(async (values) => {
    setUploadingAudio(true);

    try {
      let audio = normalizeSurahAudio(
        values.audio,
      );

      // Upload ONE complete Surah audio file first.
      if (values.audioFile instanceof File) {
        const uploaded =
          await uploadSurahAudio(
            values.audioFile,
          );

        const duration =
          uploaded.duration !==
            undefined &&
          uploaded.duration !== null
            ? Number(uploaded.duration) ||
              0
            : await getAudioDuration(
                values.audioFile,
              );

        audio = {
          url: uploaded.url,
          storageKey:
            uploaded.key ||
            uploaded.storageKey ||
            null,
          duration,
          reciter:
            values.audio?.reciter ||
            "",
        };
      }

      const payload = {
        number: Number(values.number),

        arabicName: values.arabicName,

        transliteration:
          values.transliteration,

        englishName:
          values.englishName,

        revelationType:
          values.revelationType ||
          "Meccan",

        totalAyahs:
          Number(values.totalAyahs) || 1,

        status:
          values.status || "draft",

        audio,

        audioFile: undefined,
      };

      if (isNew) {
        const response =
          await quranService.createSurah(
            payload,
          );

        const created =
          unwrapData(response);

        const createdId =
          getId(created);

        if (!createdId) {
          throw new Error(
            "Surah created but no Surah ID was returned.",
          );
        }

        toast.success(
          "Surah created.",
        );

        navigate(
          `/quran/surahs/${createdId}`,
          {
            replace: true,
          },
        );
      } else {
        await quranService.updateSurah(
          id,
          payload,
        );

        form.setValues({
          ...values,
          revelationType:
            payload.revelationType,
          totalAyahs:
            payload.totalAyahs,
          audio,
          audioFile: null,
        });

        setAudioPreviewUrl("");

        toast.success(
          "Surah updated.",
        );
      }
    } catch (error) {
      toast.error(
        error?.message ||
          "Unable to save Surah.",
      );
    } finally {
      setUploadingAudio(false);
    }
  });

  // =========================================================
  // Surah audio selected
  // =========================================================

  const handleSurahAudioChange = async (
    event,
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !file.type.startsWith(
        "audio/",
      )
    ) {
      toast.error(
        "Please select a valid audio file.",
      );

      event.target.value = "";

      return;
    }

    try {
      const duration =
        await getAudioDuration(
          file,
        );

      const localUrl =
        URL.createObjectURL(
          file,
        );

      if (audioPreviewUrl) {
        URL.revokeObjectURL(
          audioPreviewUrl,
        );
      }

      setAudioPreviewUrl(
        localUrl,
      );

      form.setValues(
        (current) => ({
          ...current,

          audioFile: file,

          audio: {
            ...(current.audio ||
              {}),
            url: null,
            storageKey: null,
            duration,
          },
        }),
      );
    } catch (error) {
      toast.error(
        error?.message ||
          "Unable to read audio file.",
      );
    }
  };

  const removeSurahAudio = () => {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(
        audioPreviewUrl,
      );
    }

    setAudioPreviewUrl("");

    form.setValues(
      (current) => ({
        ...current,
        audioFile: null,
      }),
    );
  };

  // =========================================================
  // AI-assisted timing
  // =========================================================

  const autoGenerateTimings = async () => {
    if (isNew) {
      toast.error("Save the Surah first.");
      return;
    }

    const audioUrl = form.values.audio?.url;

    if (!audioUrl) {
      toast.error("Upload and save the complete Surah audio first.");
      return;
    }

    if (!ayahs.length) {
      toast.error("Add the verified Ayahs first.");
      return;
    }

    setAutoTimingLoading(true);
    setAutoTimingPreview(null);

    try {
      const response = await fetch("http://127.0.0.1:8765/align", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          audioUrl,
          ayahs: ayahs
            .slice()
            .sort((a, b) => Number(a.number) - Number(b.number))
            .map((ayah) => ({
              ayahNumber: Number(ayah.number),
              arabicText: ayah.arabic,
            })),
        }),
      });

      const body = await response.json();

      if (!response.ok || !body?.success) {
        throw new Error(body?.detail || body?.message || "AI timing analysis failed.");
      }

      const generated = Array.isArray(body.ayahs) ? body.ayahs : [];

      setAutoTimingPreview(generated);

      setAyahs((current) =>
        current.map((ayah) => {
          const match = generated.find(
            (item) => Number(item.ayahNumber) === Number(ayah.number),
          );

          if (!match) return ayah;

          return {
            ...ayah,
            startTime:
              match.startTime !== null && match.startTime !== undefined
                ? Number(match.startTime)
                : ayah.startTime,
            endTime:
              match.endTime !== null && match.endTime !== undefined
                ? Number(match.endTime)
                : ayah.endTime,
            words: Array.isArray(match.words)
              ? match.words.map((word) => ({
                  position: Number(word.position),
                  text: word.text,
                  startTime: Number(word.startTime),
                  endTime: Number(word.endTime),
                }))
              : ayah.words,
          };
        }),
      );

      toast.success("AI timings generated. Review them before saving.");
    } catch (error) {
      toast.error(error?.message || "Unable to generate AI timings.");
    } finally {
      setAutoTimingLoading(false);
    }
  };

  const saveGeneratedTimings = async () => {
    if (!autoTimingPreview?.length) {
      toast.error("Generate timings first.");
      return;
    }

    try {
      setAutoTimingLoading(true);

      const generatedByNumber = new Map(
        autoTimingPreview.map((item) => [Number(item.ayahNumber), item]),
      );

      const updated = [];

      for (const ayah of ayahs) {
        const generated = generatedByNumber.get(Number(ayah.number));
        if (!generated) continue;

        const payload = {
          ayahNumber: Number(ayah.number),
          arabicText: ayah.arabic,
          translation: ayah.translation || "",
          transliteration: ayah.transliteration || "",
          startTime: Number(generated.startTime ?? ayah.startTime ?? 0),
          endTime: Number(generated.endTime ?? ayah.endTime ?? 0),
          status: ayah.status || "draft",
          words: Array.isArray(generated.words)
            ? generated.words.map((word) => ({
                position: Number(word.position),
                text: word.text,
                startTime: Number(word.startTime),
                endTime: Number(word.endTime),
              }))
            : [],
        };

        if (payload.endTime <= payload.startTime) continue;

        const response = await quranService.updateAyah(ayah.id, payload);
        updated.push(normalizeAyah(unwrapData(response)));
      }

      setAyahs((current) =>
        current.map((ayah) =>
          updated.find((item) => item.id === ayah.id) || ayah,
        ),
      );

      toast.success(`${updated.length} Ayah timing record(s) saved.`);
      setAutoTimingPreview(null);
    } catch (error) {
      toast.error(error?.message || "Unable to save generated timings.");
    } finally {
      setAutoTimingLoading(false);
    }
  };

  // =========================================================
  // Open Ayah modal
  // =========================================================

  const openAyah = (data) => {
    const normalized = data
      ? normalizeAyah(data)
      : {
          ...emptyAyah,
          number: ayahs.length + 1,
        };

    ayahForm.reset({
      ...emptyAyah,
      ...normalized,

      startTime:
        normalized.startTime || 0,

      endTime:
        normalized.endTime || 0,

      words:
        Array.isArray(
          normalized.words,
        )
          ? normalized.words
          : [],
    });

    setAyahModal({
      mode: data ? "edit" : "create",

      id: data ? getId(data) : null,
    });
  };

  // =========================================================
  // Close Ayah modal
  // =========================================================

  const closeAyah = () => {
    setAyahModal(null);

    ayahForm.reset(
      emptyAyah,
    );
  };

  // =========================================================
  // Save Ayah
  // =========================================================

  const saveAyah = ayahForm.handleSubmit(
    async (values) => {
      if (!ayahModal) {
        return;
      }

      try {
        const payload = {
          surahId: id,

          ayahNumber:
            Number(values.number),

          arabicText:
            values.arabic,

          translation:
            values.translation ||
            "",

          transliteration:
            values.transliteration ||
            "",

          startTime:
            Number(
              values.startTime,
            ) || 0,

          endTime:
            Number(
              values.endTime,
            ) || 0,

          status:
            values.status ||
            "draft",

          words:
            Array.isArray(values.words)
              ? values.words.map((word, index) => ({
                  position: index + 1,
                  text: String(word.text || "").trim(),
                  startTime: Number(word.startTime) || 0,
                  endTime: Number(word.endTime) || 0,
                }))
              : [],
        };

        if (
          payload.endTime <=
          payload.startTime
        ) {
          throw new Error(
            "End time must be greater than start time.",
          );
        }

        const words = Array.isArray(payload.words) ? payload.words : [];

        for (let index = 0; index < words.length; index += 1) {
          const word = words[index];
          const start = Number(word.startTime);
          const end = Number(word.endTime);

          if (!word.text?.trim()) {
            throw new Error(`Word ${index + 1} text is required.`);
          }

          if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
            throw new Error(`Invalid timing for word ${index + 1}.`);
          }

          if (start < payload.startTime || end > payload.endTime) {
            throw new Error(`Word ${index + 1} must stay inside the Ayah timing window.`);
          }

          if (index > 0 && start < Number(words[index - 1].endTime)) {
            throw new Error(`Word ${index + 1} overlaps the previous word.`);
          }
        }

        if (
          ayahModal.mode ===
          "create"
        ) {
          const response =
            await quranService.createAyah(
              payload,
            );

          const created =
            normalizeAyah(
              unwrapData(
                response,
              ),
            );

          if (!created) {
            throw new Error(
              "Ayah was created but no Ayah data was returned.",
            );
          }

          setAyahs(
            (prev) => [
              ...prev,
              created,
            ],
          );

          toast.success(
            "Ayah added.",
          );
        } else {
          const response =
            await quranService.updateAyah(
              ayahModal.id,
              payload,
            );

          const updated =
            normalizeAyah(
              unwrapData(
                response,
              ),
            );

          setAyahs(
            (prev) =>
              prev.map(
                (item) =>
                  item.id ===
                  ayahModal.id
                    ? {
                        ...item,
                        ...(updated ||
                          {}),
                      }
                    : item,
              ),
          );

          toast.success(
            "Ayah updated.",
          );
        }

        closeAyah();
      } catch (error) {
        toast.error(
          error?.message ||
            "Unable to save Ayah.",
        );
      }
    },
  );

  // =========================================================
  // Delete Ayah
  // =========================================================

  const askDeleteAyah = (ayah) => {
    setConfirm({
      title: "Delete this Ayah?",

      message: `Ayah ${ayah.number} will be permanently removed.`,

      onConfirm: async () => {
        try {
          await quranService.deleteAyah(ayah.id);

          setAyahs((prev) => prev.filter((item) => item.id !== ayah.id));

          toast.success("Ayah deleted.");
        } catch (error) {
          toast.error(error?.message || "Unable to delete Ayah.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  // =========================================================
  // Format duration
  // =========================================================

  const formatDuration = (seconds) => {
    const value = Number(seconds) || 0;

    if (!value) {
      return "0:00";
    }

    const minutes = Math.floor(value / 60);

    const remaining = Math.floor(value % 60);

    return `${minutes}:${String(remaining).padStart(2, "0")}`;
  };

  // =========================================================
  // Loading
  // =========================================================

  if (loading) {
    return <LoadingState label="Loading Surah…" />;
  }

  // =========================================================
  // UI
  // =========================================================

  return (
    <>
      <PageHeader
        title={
          isNew
            ? "Add Surah"
            : `Edit Surah — ${form.values.transliteration || ""}`
        }
        description="Surah metadata and Ayah content are served to the website and mobile app from the same API."
        actions={
          <>
            <Button
              variant="secondary"
              icon={ArrowLeft}
              onClick={() => navigate("/quran/surahs")}
            >
              Back
            </Button>

            <Button icon={Save} loading={form.submitting} onClick={submit}>
              {isNew ? "Create Surah" : "Save changes"}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        {/* =====================================================
            SURAH DETAILS
        ====================================================== */}

        <Card className="xl:col-span-1">
          <CardHeader title="Surah details" />

          <CardBody className="space-y-4">
            <FormGrid>
              <Input
                label="Surah number"
                name="number"
                type="number"
                required
                value={form.values.number}
                onChange={form.handleChange}
                error={form.errors.number}
              />

              <Input
                label="Number of Ayahs"
                name="totalAyahs"
                type="number"
                value={form.values.totalAyahs}
                onChange={form.handleChange}
              />
            </FormGrid>

            <Input
              label="Arabic name"
              name="arabicName"
              dir="rtl"
              required
              value={form.values.arabicName}
              onChange={form.handleChange}
              error={form.errors.arabicName}
            />

            <Input
              label="Transliteration"
              name="transliteration"
              required
              value={form.values.transliteration}
              onChange={form.handleChange}
              error={form.errors.transliteration}
            />

            <Input
              label="English name"
              name="englishName"
              required
              value={form.values.englishName}
              onChange={form.handleChange}
              error={form.errors.englishName}
            />

            <FormGrid>
              <Select
                label="Revelation type"
                name="revelationType"
                value={form.values.revelationType}
                onChange={form.handleChange}
                options={["Meccan", "Medinan"]}
              />

              <Select
                label="Status"
                name="status"
                value={form.values.status}
                onChange={form.handleChange}
                options={["draft", "published", "disabled"]}
              />
            </FormGrid>
          </CardBody>

          <CardFooter>
            <Button
              variant="secondary"
              onClick={() => navigate("/quran/surahs")}
            >
              Cancel
            </Button>

            <Button icon={Save} loading={form.submitting} onClick={submit}>
              Save
            </Button>
          </CardFooter>
        </Card>

        {/* =====================================================
            COMPLETE SURAH AUDIO
        ====================================================== */}

        <Card className="xl:col-span-1">
          <CardHeader
            title="Complete Surah audio"
            description="Upload one complete recitation file. Ayahs use timestamps inside this file."
          />

          <CardBody className="space-y-4">
            {audioPreviewUrl ? (
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-emerald-800">
                      New audio selected
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {form.values.audioFile?.name}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500">
                      Duration: {formatDuration(form.values.audio?.duration)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={removeSurahAudio}
                    disabled={uploadingAudio}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                    aria-label="Remove selected Surah audio"
                  >
                    <X size={14} />
                  </button>
                </div>

                <audio
                  controls
                  preload="metadata"
                  src={audioPreviewUrl}
                  className="w-full"
                />
              </div>
            ) : form.values.audio?.url ? (
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-medium text-slate-700">
                  Current Surah audio
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Reciter: {form.values.audio?.reciter || "Not specified"}
                </p>

                <p className="text-xs text-slate-500">
                  Duration: {formatDuration(form.values.audio?.duration)}
                </p>

                <audio
                  controls
                  preload="metadata"
                  src={form.values.audio.url}
                  className="mt-3 w-full"
                />

                <p className="mt-2 break-all text-[10px] text-slate-400">
                  {form.values.audio.url}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center">
                <UploadCloud
                  size={28}
                  className="mx-auto text-emerald-600"
                />

                <p className="mt-2 text-sm font-medium text-slate-700">
                  No Surah audio uploaded
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Upload the complete Surah MP3/M4A/WAV.
                </p>
              </div>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-5 py-7 text-center transition hover:border-emerald-400 hover:bg-emerald-50/30">
              <UploadCloud
                size={26}
                className="text-emerald-600"
              />

              <span className="mt-2 text-sm font-medium text-slate-700">
                Choose complete Surah audio
              </span>

              <span className="mt-1 text-xs text-slate-400">
                MP3 / M4A / WAV
              </span>

              <input
                type="file"
                accept="audio/*,.mp3,.m4a,.wav"
                className="hidden"
                onChange={handleSurahAudioChange}
                disabled={uploadingAudio}
              />
            </label>

            <Input
              label="Approved reciter"
              value={form.values.audio?.reciter || ""}
              onChange={(event) =>
                form.setValues((current) => ({
                  ...current,
                  audio: {
                    ...(current.audio || {}),
                    reciter: event.target.value,
                  },
                }))
              }
              placeholder="Approved reciter name"
            />

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
              <div className="flex items-start gap-3">
                <Sparkles size={18} className="mt-0.5 text-indigo-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">AI word timing</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Existing verified Quran text is used as the source of truth. AI only detects where each word is spoken in the complete Surah audio.
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={WandSparkles}
                  loading={autoTimingLoading}
                  onClick={autoGenerateTimings}
                  disabled={isNew || !form.values.audio?.url || ayahs.length === 0}
                >
                  Generate timings
                </Button>

                {autoTimingPreview?.length > 0 && (
                  <Button
                    size="sm"
                    icon={Save}
                    loading={autoTimingLoading}
                    onClick={saveGeneratedTimings}
                  >
                    Save AI timings
                  </Button>
                )}
              </div>

              {autoTimingPreview?.length > 0 && (
                <p className="mt-2 text-[11px] text-indigo-700">
                  AI result loaded into the Ayah editor. Review before saving.
                </p>
              )}
            </div>

            {uploadingAudio && (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                <UploadCloud size={16} />
                <span>Uploading complete Surah audio…</span>
              </div>
            )}
          </CardBody>
        </Card>

        {/* =====================================================
            AYAH MANAGEMENT
        ====================================================== */}

        <Card className="xl:col-span-2">
          <CardHeader
            title="Ayah management"
            description={
              isNew
                ? "Save the Surah first to add Ayahs."
                : `${ayahs.length} ayah record(s)`
            }
            actions={
              <Button
                size="sm"
                icon={Plus}
                disabled={isNew}
                onClick={() => openAyah(null)}
              >
                Add Ayah
              </Button>
            }
          />

          {isNew ? (
            <EmptyState
              title="Ayahs unavailable"
              description="Create the Surah record first — Ayahs are attached to a saved Surah."
            />
          ) : ayahs.length === 0 ? (
            <EmptyState
              title="No Ayahs found."
              description="Add Ayah text and timing boundaries for the single Surah audio file."
              actionLabel="Add Ayah"
              onAction={() => openAyah(null)}
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {ayahs.map((ayah) => (
                <li key={ayah.id} className="px-4 py-4 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-deep">
                          {ayah.number}
                        </span>

                        <StatusBadge status={ayah.status} />

                        {ayah.endTime > ayah.startTime && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">
                            <Play size={10} />
                            Timed
                          </span>
                        )}

                        {Array.isArray(ayah.words) && ayah.words.length > 0 && (
                          <span className="rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-700">
                            {ayah.words.length} words timed
                          </span>
                        )}
                      </div>

                      <p
                        dir="rtl"
                        className="mt-2 text-lg leading-loose text-forest-900"
                      >
                        {ayah.arabic}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        {ayah.translation}
                      </p>

                      {ayah.transliteration && (
                        <p className="mt-0.5 text-xs italic text-slate-400">
                          {ayah.transliteration}
                        </p>
                      )}

                      {ayah.endTime > ayah.startTime && (
                        <div className="mt-2 text-xs text-slate-400">
                          Timing: {formatDuration(ayah.startTime)} → {formatDuration(ayah.endTime)}
                        </div>
                      )}

                    </div>

                    <RowActions
                      actions={[
                        {
                          icon: Pencil,
                          label: "Edit ayah",
                          onClick: () => openAyah(ayah),
                        },

                        {
                          icon: Trash2,
                          label: "Delete ayah",
                          tone: "danger",
                          onClick: () => askDeleteAyah(ayah),
                        },
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* =======================================================
          AYAH MODAL
      ======================================================== */}

      <Modal
        open={Boolean(ayahModal)}
        onClose={uploadingAudio ? undefined : closeAyah}
        title={ayahModal?.mode === "edit" ? "Edit Ayah" : "Add Ayah"}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeAyah}
              disabled={uploadingAudio}
            >
              Cancel
            </Button>

            <Button
              onClick={saveAyah}
              loading={ayahForm.submitting || uploadingAudio}
              icon={uploadingAudio ? UploadCloud : Save}
            >
              {uploadingAudio ? "Uploading…" : "Save ayah"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {/* ---------------------------------------------------
              Basic Ayah fields
          ---------------------------------------------------- */}

          <FormGrid>
            <Input
              label="Ayah number"
              name="number"
              type="number"
              required
              value={ayahForm.values.number}
              onChange={ayahForm.handleChange}
              error={ayahForm.errors.number}
            />

            <Select
              label="Status"
              name="status"
              value={ayahForm.values.status}
              onChange={ayahForm.handleChange}
              options={["draft", "published"]}
            />
          </FormGrid>

          <Textarea
            label="Arabic text"
            name="arabic"
            dir="rtl"
            rows={3}
            required
            value={ayahForm.values.arabic}
            onChange={ayahForm.handleChange}
            error={ayahForm.errors.arabic}
          />

          <Textarea
            label="Translation"
            name="translation"
            rows={3}
            value={ayahForm.values.translation}
            onChange={ayahForm.handleChange}
          />

          <Input
            label="Transliteration"
            name="transliteration"
            value={ayahForm.values.transliteration}
            onChange={ayahForm.handleChange}
          />

          {/* ---------------------------------------------------
              Single-Surah audio timing
          ---------------------------------------------------- */}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3">
              <p className="text-sm font-semibold text-slate-800">
                Audio timing
              </p>

              <p className="mt-1 text-xs text-slate-500">
                These timestamps point into the ONE complete Surah audio file.
              </p>
            </div>

            <FormGrid>
              <Input
                label="Start time (seconds)"
                name="startTime"
                type="number"
                step="0.001"
                min="0"
                required
                value={ayahForm.values.startTime}
                onChange={ayahForm.handleChange}
              />

              <Input
                label="End time (seconds)"
                name="endTime"
                type="number"
                step="0.001"
                min="0"
                required
                value={ayahForm.values.endTime}
                onChange={ayahForm.handleChange}
              />
            </FormGrid>

            <p className="mt-3 text-xs text-slate-400">
              Word-level timing is generated by the AI alignment service and can be corrected manually below.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">Word timing</p>
                <p className="mt-1 text-xs text-slate-500">Each word must stay inside this Ayah's timing window and must not overlap the previous word.</p>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const split = String(ayahForm.values.arabic || "").trim().split(/\s+/).filter(Boolean);
                    ayahForm.setValue(
                      "words",
                      split.map((text, index) => ({
                        position: index + 1,
                        text,
                        startTime: Number(ayahForm.values.startTime) || 0,
                        endTime: Number(ayahForm.values.startTime) || 0,
                      })),
                    );
                  }}
                >
                  Split words from Arabic text
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    ayahForm.setValue("words", [
                      ...(Array.isArray(ayahForm.values.words) ? ayahForm.values.words : []),
                      {
                        position: (Array.isArray(ayahForm.values.words) ? ayahForm.values.words.length : 0) + 1,
                        text: "",
                        startTime: Number(ayahForm.values.startTime) || 0,
                        endTime: Number(ayahForm.values.startTime) || 0,
                      },
                    ]);
                  }}
                >
                  Add word
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => ayahForm.setValue("words", [])}
                >
                  Clear all
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {(Array.isArray(ayahForm.values.words) ? ayahForm.values.words : []).map((word, index) => (
                <div key={`${word.position}-${index}`} className="grid grid-cols-[48px_minmax(0,1fr)_120px_120px_36px] items-end gap-2">
                  <div className="rounded-lg bg-slate-50 px-2 py-2 text-center text-xs font-medium text-slate-500">
                    {index + 1}
                  </div>

                  <Input
                    label={index === 0 ? "Word" : ""}
                    dir="rtl"
                    value={word.text || ""}
                    onChange={(event) => {
                      const next = [...ayahForm.values.words];
                      next[index] = { ...next[index], text: event.target.value, position: index + 1 };
                      ayahForm.setValue("words", next);
                    }}
                  />

                  <Input
                    label={index === 0 ? "Start (s)" : ""}
                    type="number"
                    step="0.001"
                    min="0"
                    value={word.startTime ?? 0}
                    onChange={(event) => {
                      const next = [...ayahForm.values.words];
                      next[index] = { ...next[index], startTime: Number(event.target.value) || 0, position: index + 1 };
                      ayahForm.setValue("words", next);
                    }}
                  />

                  <Input
                    label={index === 0 ? "End (s)" : ""}
                    type="number"
                    step="0.001"
                    min="0"
                    value={word.endTime ?? 0}
                    onChange={(event) => {
                      const next = [...ayahForm.values.words];
                      next[index] = { ...next[index], endTime: Number(event.target.value) || 0, position: index + 1 };
                      ayahForm.setValue("words", next);
                    }}
                  />

                  <button
                    type="button"
                    className="mb-1 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-500 hover:bg-red-50"
                    onClick={() => {
                      const next = ayahForm.values.words.filter((_, wordIndex) => wordIndex !== index).map((item, wordIndex) => ({ ...item, position: wordIndex + 1 }));
                      ayahForm.setValue("words", next);
                    }}
                    aria-label={`Remove word ${index + 1}`}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}

              {(!ayahForm.values.words || ayahForm.values.words.length === 0) && (
                <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
                  No word timings yet. Use “Split words from Arabic text” or generate AI timings from the Surah audio.
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal>

      {/* =======================================================
          CONFIRM DELETE
      ======================================================== */}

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

export default SurahEditor;
