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
  Wand2,
  CheckCircle2,
  RefreshCw,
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
import { fetchAllPages } from "../../utils/fetchAllPages";

// =========================================================
// LOCAL AI TIMING SERVER
// =========================================================
//
// quran-ai-auto-timing package:
// http://127.0.0.1:8765
//
// Endpoint:
// POST http://127.0.0.1:8765/align
//
// AI is used ONLY for timing.
//
// IMPORTANT:
// AI word text is NEVER trusted as Quran text.
//
// Original Quran Arabic text always comes from
// the database and is preserved exactly.
// =========================================================

const AI_TIMING_URL = "http://127.0.0.1:8765/align";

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

  // ONE complete audio file for entire Surah.
  audio: {
    url: null,
    storageKey: null,
    duration: null,
    reciter: null,
  },

  // Local-only browser File object.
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

  // Timing inside ONE complete Surah audio.
  startTime: 0,
  endTime: 0,

  // Word-level timing.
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

// =========================================================
// Normalize Surah audio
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

// =========================================================
// Normalize Ayah
// =========================================================

const normalizeAyah = (ayah) => {
  if (!ayah) {
    return null;
  }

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
// Get ORIGINAL Quran words
// =========================================================
//
// IMPORTANT:
//
// Do NOT normalize this text.
// Do NOT remove harakaat, shadda, sukun, madd,
// dagger alif, Quranic marks or any Arabic diacritics.
//
// Whatever is stored in database is preserved exactly.
// =========================================================

const getOriginalArabicWords = (arabicText) => {
  return String(arabicText || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
};

// =========================================================
// Merge AI timings with ORIGINAL Quran words
// =========================================================
//
// We completely IGNORE AI `text`.
// Only startTime / endTime come from AI.
// =========================================================

const mergeAiWordsWithOriginal = (arabicText, aiWords) => {
  const originalWords = getOriginalArabicWords(arabicText);

  const timingWords = Array.isArray(aiWords) ? aiWords : [];

  if (!originalWords.length) {
    return [];
  }

  if (!timingWords.length) {
    return [];
  }

  // AI timing count must match Quran word count.
  //
  // We do NOT silently save mismatched data because that could
  // attach a timing to the wrong Quran word.
  if (originalWords.length !== timingWords.length) {
    throw new Error(
      `AI word count mismatch. Quran has ${originalWords.length} words but AI returned ${timingWords.length} timings.`,
    );
  }

  return originalWords.map((originalWord, index) => {
    const aiWord = timingWords[index];

    return {
      // Always use sequential position.
      position: index + 1,

      // CRITICAL:
      // Use ORIGINAL Quran word.
      // Never use aiWord.text here.
      text: originalWord,

      // Only timing comes from AI.
      startTime: Number(aiWord?.startTime) || 0,

      endTime: Number(aiWord?.endTime) || 0,
    };
  });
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
// Upload complete Surah audio
// =========================================================

const uploadSurahAudio = async (file) => {
  if (!file) {
    throw new Error("No Surah audio file selected.");
  }

  const formData = new FormData();

  formData.append("file", file);

  const response = await upload("/admin/uploads/audio", formData);

  const data = unwrapData(response);

  if (!data?.url) {
    throw new Error("Audio upload succeeded but no audio URL was returned.");
  }

  return data;
};

// =========================================================
// Clean word data before saving
// =========================================================
//
// This cleans timing data only.
// It does NOT modify Quran Arabic text.
// =========================================================

const cleanWordsForSave = (words) => {
  return (Array.isArray(words) ? words : [])
    .map((word, index) => ({
      position: index + 1,

      // Do NOT normalize Arabic here.
      text: String(word?.text || "").trim(),

      startTime: Number(word?.startTime) || 0,

      endTime: Number(word?.endTime) || 0,
    }))
    .filter((word) => word.text);
};

// =========================================================
// Validate word timings
// =========================================================

const validateWordTimings = (words, ayahStart, ayahEnd) => {
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];

    if (word.endTime <= word.startTime) {
      throw new Error(
        `Word ${i + 1} ("${
          word.text
        }") end time must be greater than start time.`,
      );
    }

    if (word.startTime < ayahStart || word.endTime > ayahEnd) {
      throw new Error(
        `Word ${i + 1} ("${
          word.text
        }") must stay inside the Ayah timing window.`,
      );
    }

    if (i > 0 && word.startTime < words[i - 1].endTime) {
      throw new Error(
        `Word ${i + 1} ("${word.text}") overlaps the previous word.`,
      );
    }
  }
};

// =========================================================
// Split Arabic into words (original Arabic, no normalization)
// =========================================================

const splitWordsFromArabic = (arabicText, startTime, endTime) => {
  const tokens = getOriginalArabicWords(arabicText);

  if (!tokens.length) {
    return [];
  }

  const start = Number(startTime) || 0;

  const end = Number(endTime) || 0;

  const span = end > start ? end - start : 0;

  const step = span > 0 ? span / tokens.length : 0;

  return tokens.map((text, index) => ({
    position: index + 1,

    // Original Quran word.
    text,

    startTime: step > 0 ? Number((start + step * index).toFixed(3)) : 0,

    endTime: step > 0 ? Number((start + step * (index + 1)).toFixed(3)) : 0,
  }));
};

// =========================================================
// Renumber words
// =========================================================

const renumberWords = (words) => {
  return (Array.isArray(words) ? words : []).map((word, index) => ({
    ...word,

    position: index + 1,
  }));
};

// =========================================================
// Component
// =========================================================

export function SurahEditor() {
  const { id } = useParams();

  const isNew = id === "new";

  const navigate = useNavigate();

  const toast = useToast();

  // =======================================================
  // State
  // =======================================================

  const [loading, setLoading] = useState(!isNew);

  const [ayahs, setAyahs] = useState([]);

  const [ayahModal, setAyahModal] = useState(null);

  const [confirm, setConfirm] = useState(null);

  const [uploadingAudio, setUploadingAudio] = useState(false);

  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");

  // =======================================================
  // AI states
  // =======================================================

  const [aiLoading, setAiLoading] = useState(false);

  const [aiResults, setAiResults] = useState([]);

  const [aiDirty, setAiDirty] = useState(false);

  const [aiError, setAiError] = useState("");

  // =======================================================
  // Forms
  // =======================================================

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
      form.setValues({
        ...emptySurah,

        audio: {
          ...emptySurah.audio,
        },
      });

      setAyahs([]);

      setAiResults([]);

      setAiDirty(false);

      setAiError("");

      setLoading(false);

      return undefined;
    }

    let active = true;

    setLoading(true);

    /*
     * PAGINATION FIX:
     * Load ALL pages of Ayahs, not only the first page.
     */
    Promise.all([
      quranService.getSurah(id),
      fetchAllPages((params) => quranService.listAyahs(id, params)),
    ])
      .then(([surah, list]) => {
        if (!active) {
          return;
        }

        if (surah) {
          form.setValues({
            ...emptySurah,

            ...surah,

            revelationType:
              surah.revelationType || surah.revelation || "Meccan",

            totalAyahs: surah.totalAyahs ?? surah.ayahCount ?? "",

            audio: normalizeSurahAudio(surah.audio),

            audioFile: null,
          });
        }

        const normalized = Array.isArray(list)
          ? list
              .map(normalizeAyah)
              .filter(Boolean)
              .sort((a, b) => Number(a.number) - Number(b.number))
          : [];

        setAyahs(normalized);

        setAiResults([]);

        setAiDirty(false);

        setAiError("");
      })
      .catch((error) => {
        if (!active) {
          return;
        }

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
  // Cleanup local audio preview
  // =========================================================

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  // =========================================================
  // Surah Save
  // =========================================================

  const submit = form.handleSubmit(async (values) => {
    setUploadingAudio(true);

    try {
      let audio = normalizeSurahAudio(values.audio);

      // -------------------------------------------------
      // Upload ONE complete Surah audio file.
      // -------------------------------------------------

      if (values.audioFile instanceof File) {
        const uploaded = await uploadSurahAudio(values.audioFile);

        const duration =
          uploaded.duration !== undefined && uploaded.duration !== null
            ? Number(uploaded.duration) || 0
            : await getAudioDuration(values.audioFile);

        audio = {
          url: uploaded.url,

          storageKey: uploaded.key || uploaded.storageKey || null,

          duration,

          reciter: values.audio?.reciter || "",
        };
      }

      // -------------------------------------------------
      // Final backend payload
      // -------------------------------------------------

      const payload = {
        number: Number(values.number),

        arabicName: values.arabicName,

        transliteration: values.transliteration,

        englishName: values.englishName,

        revelationType: values.revelationType || "Meccan",

        totalAyahs: Number(values.totalAyahs) || 1,

        status: values.status || "draft",

        audio,
      };

      // -------------------------------------------------
      // CREATE
      // -------------------------------------------------

      if (isNew) {
        const response = await quranService.createSurah(payload);

        const created = unwrapData(response);

        const createdId = getId(created);

        if (!createdId) {
          throw new Error("Surah created but no Surah ID was returned.");
        }

        toast.success("Surah created.");

        navigate(`/quran/surahs/${createdId}`, {
          replace: true,
        });

        return;
      }

      // -------------------------------------------------
      // UPDATE
      // -------------------------------------------------

      await quranService.updateSurah(id, payload);

      form.setValues({
        ...values,

        ...payload,

        audio,

        audioFile: null,
      });

      setAudioPreviewUrl("");

      // New audio means old AI results
      // are no longer valid.
      if (values.audioFile instanceof File) {
        setAiResults([]);

        setAiDirty(false);

        setAiError("");
      }

      toast.success("Surah updated.");
    } catch (error) {
      toast.error(error?.message || "Unable to save Surah.");
    } finally {
      setUploadingAudio(false);
    }
  });

  // =========================================================
  // Surah audio selected
  // =========================================================

  const handleSurahAudioChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const validAudio =
      file.type.startsWith("audio/") || /\.(mp3|m4a|wav)$/i.test(file.name);

    if (!validAudio) {
      toast.error("Please select a valid audio file.");

      event.target.value = "";

      return;
    }

    try {
      const duration = await getAudioDuration(file);

      const localUrl = URL.createObjectURL(file);

      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }

      setAudioPreviewUrl(localUrl);

      form.setValues((current) => ({
        ...current,

        audioFile: file,

        audio: {
          ...(current.audio || {}),

          url: null,

          storageKey: null,

          duration,
        },
      }));

      // Existing AI timing belongs
      // to previous audio.
      setAiResults([]);

      setAiDirty(false);

      setAiError("");
    } catch (error) {
      toast.error(error?.message || "Unable to read audio file.");
    }
  };

  // =========================================================
  // Remove selected audio
  // =========================================================

  const removeSurahAudio = () => {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }

    setAudioPreviewUrl("");

    form.setValues((current) => ({
      ...current,

      audioFile: null,
    }));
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

      startTime: Number(normalized.startTime) || 0,

      endTime: Number(normalized.endTime) || 0,

      words: Array.isArray(normalized.words) ? normalized.words : [],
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

    ayahForm.reset({
      ...emptyAyah,

      words: [],
    });
  };

  // =========================================================
  // Word timing — split
  // =========================================================

  const handleSplitWords = () => {
    const generated = splitWordsFromArabic(
      ayahForm.values.arabic,

      ayahForm.values.startTime,

      ayahForm.values.endTime,
    );

    if (!generated.length) {
      toast.error("Enter the Arabic text first.");

      return;
    }

    ayahForm.setValues((current) => ({
      ...current,

      words: generated,
    }));
  };

  // =========================================================
  // Update word field
  // =========================================================

  const updateWordField = (index, field, value) => {
    ayahForm.setValues((current) => {
      const words = Array.isArray(current.words) ? [...current.words] : [];

      const existing = words[index] || {
        position: index + 1,

        text: "",

        startTime: 0,

        endTime: 0,
      };

      words[index] = {
        ...existing,

        [field]: field === "text" ? value : Number(value) || 0,
      };

      return {
        ...current,

        words,
      };
    });
  };

  // =========================================================
  // Add word
  // =========================================================

  const addWordRow = () => {
    ayahForm.setValues((current) => {
      const words = Array.isArray(current.words) ? [...current.words] : [];

      const last = words[words.length - 1];

      const fallbackStart = Number(current.startTime) || 0;

      const start = last?.endTime ?? fallbackStart;

      words.push({
        position: words.length + 1,

        text: "",

        startTime: Number(start) || 0,

        endTime: Number(start) || 0,
      });

      return {
        ...current,

        words,
      };
    });
  };

  // =========================================================
  // Remove word
  // =========================================================

  const removeWordRow = (index) => {
    ayahForm.setValues((current) => {
      const words = Array.isArray(current.words) ? [...current.words] : [];

      words.splice(index, 1);

      return {
        ...current,

        words: renumberWords(words),
      };
    });
  };

  // =========================================================
  // Clear words
  // =========================================================

  const clearWords = () => {
    ayahForm.setValues((current) => ({
      ...current,

      words: [],
    }));
  };

  // =========================================================
  // Save Ayah
  // =========================================================

  const saveAyah = ayahForm.handleSubmit(async (values) => {
    if (!ayahModal) {
      return;
    }

    try {
      const startTime = Number(values.startTime) || 0;

      const endTime = Number(values.endTime) || 0;

      if (endTime <= startTime) {
        throw new Error("End time must be greater than start time.");
      }

      const words = cleanWordsForSave(values.words);

      validateWordTimings(words, startTime, endTime);

      const payload = {
        surahId: id,

        ayahNumber: Number(values.number),

        arabicText: values.arabic,

        translation: values.translation || "",

        transliteration: values.transliteration || "",

        startTime,

        endTime,

        status: values.status || "draft",

        words,
      };

      // =================================================
      // CREATE AYAH
      // =================================================

      if (ayahModal.mode === "create") {
        const response = await quranService.createAyah(payload);

        const created = normalizeAyah(unwrapData(response));

        if (!created) {
          throw new Error("Ayah was created but no Ayah data was returned.");
        }

        setAyahs((prev) =>
          [...prev, created].sort(
            (a, b) => Number(a.number) - Number(b.number),
          ),
        );

        toast.success("Ayah added.");
      }

      // =================================================
      // UPDATE AYAH
      // =================================================
      else {
        const response = await quranService.updateAyah(ayahModal.id, payload);

        const updated = normalizeAyah(unwrapData(response));

        setAyahs((prev) =>
          prev
            .map((item) =>
              item.id === ayahModal.id
                ? {
                    ...item,

                    ...(updated || {}),

                    ...normalizeAyah(payload),
                  }
                : item,
            )
            .sort((a, b) => Number(a.number) - Number(b.number)),
        );

        toast.success("Ayah updated.");
      }

      setAiDirty(false);

      closeAyah();
    } catch (error) {
      toast.error(error?.message || "Unable to save Ayah.");
    }
  });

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

          setAiResults((prev) =>
            prev.filter(
              (item) => Number(item.ayahNumber) !== Number(ayah.number),
            ),
          );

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
  // AI AUTO TIMING
  // =========================================================

  const generateAiTimings = async () => {
    if (isNew) {
      toast.error("Save the Surah first before generating timings.");

      return;
    }

    const audioUrl = form.values.audio?.url;

    if (!audioUrl) {
      toast.error(
        "Save/upload the complete Surah audio first. AI reads the stored audio URL.",
      );

      return;
    }

    if (!ayahs.length) {
      toast.error("Add the Surah Ayahs first.");

      return;
    }

    setAiLoading(true);

    setAiError("");

    setAiResults([]);

    setAiDirty(false);

    try {
      const response = await fetch(AI_TIMING_URL, {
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

      let data = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.message ||
            `AI timing server returned HTTP ${response.status}.`,
        );
      }

      const results = Array.isArray(data?.ayahs) ? data.ayahs : [];

      if (!results.length) {
        throw new Error("AI server returned no Ayah timings.");
      }

      // =================================================
      // Normalize AI result
      //
      // Keep AI word timings, but DO NOT use AI word text
      // as Quran text. Merge each AI timing with the
      // ORIGINAL database Quran word.
      // =================================================

      const normalizedResults = results
        .map((result) => {
          const ayahNumber = Number(result.ayahNumber);

          const targetAyah = ayahs.find(
            (ayah) => Number(ayah.number) === ayahNumber,
          );

          if (!targetAyah) {
            return null;
          }

          const startTime =
            result.startTime != null ? Number(result.startTime) : null;

          const endTime =
            result.endTime != null ? Number(result.endTime) : null;

          const aiWords = Array.isArray(result.words) ? result.words : [];

          let words = [];

          if (aiWords.length > 0) {
            try {
              words = mergeAiWordsWithOriginal(targetAyah.arabic, aiWords);
            } catch (wordError) {
              // Do not silently save wrong
              // word-to-timing mapping.
              throw new Error(`Ayah ${ayahNumber}: ${wordError.message}`);
            }
          }

          return {
            ...result,

            ayahNumber,

            startTime,

            endTime,

            // ORIGINAL Quran words with AI timing.
            words,
          };
        })
        .filter(Boolean)
        .sort((a, b) => Number(a.ayahNumber) - Number(b.ayahNumber));

      if (!normalizedResults.length) {
        throw new Error(
          "AI response could not be matched with the existing Ayahs.",
        );
      }

      setAiResults(normalizedResults);

      setAiDirty(true);

      const matched = normalizedResults.filter(
        (item) =>
          item.startTime != null &&
          item.endTime != null &&
          Number(item.endTime) > Number(item.startTime),
      ).length;

      toast.success(
        `AI generated timings for ${matched}/${ayahs.length} Ayahs. Original Quran text preserved.`,
      );
    } catch (error) {
      const message = error?.message || "AI timing generation failed.";

      setAiError(message);

      toast.error(message);
    } finally {
      setAiLoading(false);
    }
  };

  // =========================================================
  // Save AI timings
  //
  // `result.words` already contains ORIGINAL Quran words.
  // The Arabic text always comes from target.arabic.
  // =========================================================

  const saveAiTimings = async () => {
    if (!aiResults.length) {
      return;
    }

    setAiLoading(true);

    try {
      const sorted = aiResults
        .slice()
        .sort((a, b) => Number(a.ayahNumber) - Number(b.ayahNumber));

      const updatedLocal = [...ayahs];

      let savedCount = 0;

      for (const result of sorted) {
        const target = updatedLocal.find(
          (ayah) => Number(ayah.number) === Number(result.ayahNumber),
        );

        if (!target) {
          continue;
        }

        const startTime =
          result.startTime != null ? Number(result.startTime) : null;

        const endTime = result.endTime != null ? Number(result.endTime) : null;

        if (startTime == null || endTime == null || endTime <= startTime) {
          continue;
        }

        const aiWords = Array.isArray(result.words) ? result.words : [];

        let words = [];

        if (aiWords.length > 0) {
          words = mergeAiWordsWithOriginal(target.arabic, aiWords);
        }

        // If AI returned no words, don't overwrite
        // existing word timings.
        if (aiWords.length === 0) {
          words = Array.isArray(target.words) ? target.words : [];
        }

        words = cleanWordsForSave(words);

        if (words.length > 0) {
          validateWordTimings(words, startTime, endTime);
        }

        const payload = {
          surahId: id,

          ayahNumber: Number(target.number),

          // Never use AI generated Arabic.
          // Always preserve database Quran text.
          arabicText: target.arabic,

          translation: target.translation || "",

          transliteration: target.transliteration || "",

          startTime,

          endTime,

          status: target.status || "draft",

          words,
        };

        const response = await quranService.updateAyah(target.id, payload);

        const saved = normalizeAyah(unwrapData(response));

        const localIndex = updatedLocal.findIndex(
          (ayah) => ayah.id === target.id,
        );

        if (localIndex >= 0) {
          updatedLocal[localIndex] = {
            ...updatedLocal[localIndex],

            arabic: target.arabic,

            arabicText: target.arabic,

            translation: target.translation || "",

            transliteration: target.transliteration || "",

            startTime,

            endTime,

            words,

            ...(saved || {}),
          };

          // Final protection: keep original Quran Arabic.
          updatedLocal[localIndex].arabic = target.arabic;
        }

        savedCount += 1;
      }

      setAyahs(
        updatedLocal.sort((a, b) => Number(a.number) - Number(b.number)),
      );

      setAiDirty(false);

      toast.success(
        `AI timings saved for ${savedCount} Ayahs. Original Quran text and Harakaat preserved.`,
      );
    } catch (error) {
      toast.error(error?.message || "Unable to save AI timings.");
    } finally {
      setAiLoading(false);
    }
  };

  // =========================================================
  // Apply AI result to Ayah modal
  // (preview also uses ORIGINAL Quran words)
  // =========================================================

  const applyAiResultToModal = (result) => {
    const target = ayahs.find(
      (ayah) => Number(ayah.number) === Number(result.ayahNumber),
    );

    if (!target) {
      return;
    }

    const startTime =
      result.startTime != null
        ? Number(result.startTime)
        : Number(target.startTime) || 0;

    const endTime =
      result.endTime != null
        ? Number(result.endTime)
        : Number(target.endTime) || 0;

    let words = Array.isArray(result.words) ? result.words : [];

    if (words.length > 0) {
      try {
        words = mergeAiWordsWithOriginal(target.arabic, words);
      } catch (error) {
        toast.error(
          error?.message ||
            "AI word timing does not match the original Quran words.",
        );

        return;
      }
    } else {
      words = Array.isArray(target.words) ? target.words : [];
    }

    ayahForm.reset({
      ...emptyAyah,

      ...target,

      number: target.number,

      // Original Quran Arabic.
      arabic: target.arabic,

      translation: target.translation,

      transliteration: target.transliteration,

      status: target.status,

      startTime,

      endTime,

      words,
    });

    setAyahModal({
      mode: "edit",

      id: target.id,
    });
  };

  // =========================================================
  // Loading
  // =========================================================

  if (loading) {
    return <LoadingState label="Loading Surah…" />;
  }

  // =========================================================
  // Derived values
  // =========================================================

  const currentWords = Array.isArray(ayahForm.values.words)
    ? ayahForm.values.words
    : [];

  const hasStoredAudio = Boolean(form.values.audio?.url);

  const aiMatchedCount = aiResults.filter(
    (item) =>
      item.startTime != null &&
      item.endTime != null &&
      Number(item.endTime) > Number(item.startTime),
  ).length;

  const aiWordCount = aiResults.reduce(
    (total, item) =>
      total + (Array.isArray(item.words) ? item.words.length : 0),
    0,
  );

  // =========================================================
  // UI
  // =========================================================

  return (
    <>
      {/* =====================================================
          PAGE HEADER
      ====================================================== */}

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
              disabled={uploadingAudio || aiLoading}
            >
              Back
            </Button>

            <Button
              icon={Save}
              loading={form.submitting || uploadingAudio}
              onClick={submit}
              disabled={aiLoading}
            >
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
              disabled={form.submitting || uploadingAudio || aiLoading}
            >
              Cancel
            </Button>

            <Button
              icon={Save}
              loading={form.submitting || uploadingAudio}
              onClick={submit}
              disabled={aiLoading}
            >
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
            description="Upload one complete recitation file. Ayahs and words use timestamps inside this single file."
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
                    disabled={uploadingAudio || aiLoading}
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
            ) : hasStoredAudio ? (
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
                <UploadCloud size={28} className="mx-auto text-emerald-600" />

                <p className="mt-2 text-sm font-medium text-slate-700">
                  No Surah audio uploaded
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Upload the complete Surah MP3/M4A/WAV.
                </p>
              </div>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-5 py-7 text-center transition hover:border-emerald-400 hover:bg-emerald-50/30">
              <UploadCloud size={26} className="text-emerald-600" />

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
                disabled={uploadingAudio || aiLoading}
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
              disabled={aiLoading}
            />

            {/* =================================================
                AI AUTO TIMING PANEL
            ================================================== */}

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-3">
                <Wand2 size={20} className="mt-0.5 shrink-0 text-emerald-700" />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-emerald-900">
                    AI auto timing
                  </p>

                  <p className="mt-1 text-xs leading-5 text-emerald-800">
                    WhisperX aligns the existing Arabic Ayah text against this
                    ONE complete Surah audio file and generates Ayah + word
                    timestamps. Original Quran text and Harakaat are preserved.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      icon={aiLoading ? RefreshCw : Wand2}
                      loading={aiLoading}
                      disabled={
                        !hasStoredAudio ||
                        !ayahs.length ||
                        isNew ||
                        uploadingAudio
                      }
                      onClick={generateAiTimings}
                    >
                      {aiLoading ? "Processing…" : "Generate AI timings"}
                    </Button>

                    {aiResults.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        icon={CheckCircle2}
                        disabled={aiLoading || uploadingAudio || !aiDirty}
                        onClick={saveAiTimings}
                      >
                        Save AI timings
                      </Button>
                    )}
                  </div>

                  {aiResults.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-emerald-200 bg-white p-2">
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          Ayahs
                        </p>

                        <p className="mt-1 text-sm font-semibold text-emerald-800">
                          {aiMatchedCount}/{ayahs.length}
                        </p>
                      </div>

                      <div className="rounded-lg border border-emerald-200 bg-white p-2">
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          Words
                        </p>

                        <p className="mt-1 text-sm font-semibold text-emerald-800">
                          {aiWordCount}
                        </p>
                      </div>
                    </div>
                  )}

                  {aiResults.length > 0 && (
                    <p className="mt-2 text-[11px] text-emerald-700">
                      AI provides timing only. The original database Quran words
                      are used for saving and display.
                    </p>
                  )}

                  {aiError && (
                    <p className="mt-2 break-words rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-600">
                      {aiError}
                    </p>
                  )}
                </div>
              </div>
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
                disabled={isNew || uploadingAudio || aiLoading}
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
                      <div className="flex flex-wrap items-center gap-2">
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
                          <span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-medium text-sky-700">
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
                          Timing: {formatDuration(ayah.startTime)} →{" "}
                          {formatDuration(ayah.endTime)}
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

        {/* =====================================================
            AI TIMING REVIEW
        ====================================================== */}

        {aiResults.length > 0 && (
          <Card className="xl:col-span-3">
            <CardHeader
              title="AI timing review"
              description="AI supplies timing only. Quran Arabic text is taken from the existing database and preserves all Harakaat."
              actions={
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={RefreshCw}
                    disabled={aiLoading || uploadingAudio}
                    onClick={generateAiTimings}
                  >
                    Regenerate
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    icon={CheckCircle2}
                    disabled={aiLoading || uploadingAudio || !aiDirty}
                    onClick={saveAiTimings}
                  >
                    Save all
                  </Button>
                </div>
              }
            />

            <CardBody>
              <div className="mb-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Ayahs matched
                  </p>

                  <p className="mt-1 text-lg font-semibold text-slate-800">
                    {aiMatchedCount}/{ayahs.length}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    AI word timings
                  </p>

                  <p className="mt-1 text-lg font-semibold text-slate-800">
                    {aiWordCount}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Audio
                  </p>

                  <p className="mt-1 text-lg font-semibold text-slate-800">
                    {formatDuration(form.values.audio?.duration)}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="px-2 py-2">Ayah</th>

                      <th className="px-2 py-2">Start</th>

                      <th className="px-2 py-2">End</th>

                      <th className="px-2 py-2">Duration</th>

                      <th className="px-2 py-2">Words</th>

                      <th className="px-2 py-2">Status</th>

                      <th className="px-2 py-2">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {aiResults
                      .slice()
                      .sort(
                        (a, b) => Number(a.ayahNumber) - Number(b.ayahNumber),
                      )
                      .map((result) => {
                        const matched =
                          result.startTime != null &&
                          result.endTime != null &&
                          Number(result.endTime) > Number(result.startTime);

                        const duration = matched
                          ? Number(result.endTime) - Number(result.startTime)
                          : 0;

                        const words = Array.isArray(result.words)
                          ? result.words.length
                          : 0;

                        return (
                          <tr
                            key={result.ayahNumber}
                            className="border-b border-slate-100"
                          >
                            <td className="px-2 py-3 font-semibold text-slate-800">
                              {result.ayahNumber}
                            </td>

                            <td className="px-2 py-3 font-mono">
                              {result.startTime != null
                                ? Number(result.startTime).toFixed(3)
                                : "—"}
                            </td>

                            <td className="px-2 py-3 font-mono">
                              {result.endTime != null
                                ? Number(result.endTime).toFixed(3)
                                : "—"}
                            </td>

                            <td className="px-2 py-3 font-mono">
                              {matched ? Number(duration).toFixed(3) : "—"}
                            </td>

                            <td className="px-2 py-3">{words}</td>

                            <td className="px-2 py-3">
                              {matched ? (
                                <span className="inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">
                                  Matched
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700">
                                  Review
                                </span>
                              )}
                            </td>

                            <td className="px-2 py-3">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={!matched || aiLoading}
                                onClick={() => applyAiResultToModal(result)}
                              >
                                Review Ayah
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                <strong>Important:</strong> AI timings are alignment data only.
                AI-generated word text is never saved as Quran text. The
                original database Arabic words, including Harakaat such as زبر،
                زیر، پیش، تشدید، جزم and other Quranic marks, are preserved.
              </div>
            </CardBody>
          </Card>
        )}
      </div>

      {/* =======================================================
          AYAH MODAL
      ======================================================== */}

      <Modal
        open={Boolean(ayahModal)}
        onClose={aiLoading ? undefined : closeAyah}
        title={ayahModal?.mode === "edit" ? "Edit Ayah" : "Add Ayah"}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeAyah}
              disabled={aiLoading || ayahForm.submitting}
            >
              Cancel
            </Button>

            <Button
              onClick={saveAyah}
              loading={ayahForm.submitting}
              icon={Save}
              disabled={aiLoading}
            >
              Save ayah
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {/* ---------------------------------------------------
              BASIC AYAH FIELDS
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
              AYAH AUDIO TIMING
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
          </div>

          {/* ---------------------------------------------------
              WORD TIMING
          ---------------------------------------------------- */}

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Word timing
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Word text is always the original Quran text from the Arabic
                  field. AI is used only for start/end timestamps.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleSplitWords}
                  disabled={aiLoading}
                >
                  Split words
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={addWordRow}
                  icon={Plus}
                  disabled={aiLoading}
                >
                  Add word
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={clearWords}
                  disabled={aiLoading || currentWords.length === 0}
                >
                  Clear
                </Button>
              </div>
            </div>

            {currentWords.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No word timings yet.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Use Split words for a manual starting point or apply AI
                  timings.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-slate-50">
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Original Quran word</th>
                      <th className="px-3 py-2">Start</th>
                      <th className="px-3 py-2">End</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {currentWords.map((word, index) => (
                      <tr
                        key={`${word.position}-${index}`}
                        className="border-b border-slate-100 last:border-b-0"
                      >
                        <td className="px-3 py-2 align-top font-semibold text-slate-500">
                          {index + 1}
                        </td>

                        <td className="px-3 py-2 align-top">
                          <div
                            dir="rtl"
                            className="min-w-[180px] text-right text-lg leading-8 text-forest-900"
                          >
                            {word.text}
                          </div>
                        </td>

                        <td className="px-3 py-2 align-top">
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            value={word.startTime ?? 0}
                            onChange={(event) =>
                              updateWordField(
                                index,
                                "startTime",
                                event.target.value,
                              )
                            }
                            disabled={aiLoading}
                            className="w-28 rounded-lg border border-slate-200 px-2 py-1.5 font-mono text-xs outline-none focus:border-emerald-500"
                          />
                        </td>

                        <td className="px-3 py-2 align-top">
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            value={word.endTime ?? 0}
                            onChange={(event) =>
                              updateWordField(
                                index,
                                "endTime",
                                event.target.value,
                              )
                            }
                            disabled={aiLoading}
                            className="w-28 rounded-lg border border-slate-200 px-2 py-1.5 font-mono text-xs outline-none focus:border-emerald-500"
                          />
                        </td>

                        <td className="px-3 py-2 text-right align-top">
                          <button
                            type="button"
                            onClick={() => removeWordRow(index)}
                            disabled={aiLoading}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-100 text-red-500 hover:bg-red-50 disabled:opacity-50"
                            aria-label={`Remove word ${index + 1}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-3 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">
              <strong>Quran text protection:</strong> these word labels come
              from the original Arabic Ayah text. AI transcript text is never
              copied into the Quran word field, so Harakaat and Quranic marks
              remain intact.
            </div>
          </div>
        </div>
      </Modal>

      {confirm && (
        <ConfirmDialog
          open={Boolean(confirm)}
          title={confirm.title}
          message={confirm.message}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  );
}

export default SurahEditor;
