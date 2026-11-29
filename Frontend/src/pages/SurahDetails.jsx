import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  BookOpen,
  Hash,
  List,
  ArrowLeft,
  Volume2,
  SkipBack,
  SkipForward,
  Settings2,
  Minus,
  Plus,
  X,
} from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";
import { getSurah, getVerses, getSurahs } from "../services/quranService.js";
import { useAsync } from "../hooks/useAsync.js";
import { fetchAllPages } from "../utils/fetchAllPages.js";
import { basmala } from "../data/quran.js";

import {
  PageHeader,
  Breadcrumb,
  Button,
  Badge,
  Spinner,
  EmptyState,
  ErrorState,
  Reveal,
} from "../components/common/ui.jsx";

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

const getText = (value) => {
  return String(value ?? "").trim();
};

const getNumber = (item) => {
  const value = Number(item?.number ?? item?.id ?? item?._id);

  return Number.isInteger(value) ? value : null;
};

const getEnglishName = (surah) => {
  return getText(surah?.englishName) || getText(surah?.name) || "Surah";
};

const getDisplayName = (surah) => {
  return (
    getText(surah?.transliteration) ||
    getText(surah?.name) ||
    getEnglishName(surah)
  );
};

const getArabicName = (surah) => {
  return getText(surah?.arabicName) || getText(surah?.arabic) || "";
};

const getVerseCount = (surah) => {
  const value = Number(
    surah?.totalAyahs ??
      surah?.ayahs ??
      surah?.numberOfAyahs ??
      surah?.verseCount ??
      surah?.ayahCount,
  );

  return Number.isFinite(value) ? value : null;
};

const getSurahType = (surah) => {
  const raw =
    getText(surah?.type) ||
    getText(surah?.revelationType) ||
    getText(surah?.revelation);

  if (!raw) {
    return "";
  }

  const normalized = raw.toLowerCase();

  if (
    normalized === "meccan" ||
    normalized === "makkah" ||
    normalized === "makki" ||
    normalized === "makkī"
  ) {
    return "Meccan";
  }

  if (
    normalized === "medinan" ||
    normalized === "medina" ||
    normalized === "madinah" ||
    normalized === "madani" ||
    normalized === "madanī"
  ) {
    return "Medinan";
  }

  return raw;
};

const getAyahNumber = (ayah, index) => {
  const value = Number(
    ayah?.ayahNumber ?? ayah?.number ?? ayah?.verseNumber ?? ayah?.id,
  );

  return Number.isInteger(value) ? value : index + 1;
};

const getAyahArabic = (ayah) => {
  return (
    getText(ayah?.arabicText) ||
    getText(ayah?.arabic) ||
    getText(ayah?.text) ||
    ""
  );
};

/*
 * Existing backend compatibility:
 *
 * translation    = transliteration
 * transliteration = English translation
 *
 * Keep compatibility with that existing data.
 */

const getAyahTransliteration = (ayah) => {
  return (
    getText(ayah?.translation) ||
    getText(ayah?.transliterationText) ||
    getText(ayah?.romanization) ||
    ""
  );
};

const getAyahEnglishTranslation = (ayah) => {
  return (
    getText(ayah?.transliteration) ||
    getText(ayah?.translatedText) ||
    getText(ayah?.englishTranslation) ||
    getText(ayah?.meaning) ||
    ""
  );
};

const getAyahId = (ayah, index) => {
  return ayah?.id || ayah?._id || `ayah-${index + 1}`;
};

// ------------------------------------------------------------
// Surah audio helpers
// ------------------------------------------------------------

const getSurahAudioUrl = (surah) => {
  return (
    getText(surah?.audio?.url) ||
    getText(surah?.audioUrl) ||
    getText(surah?.recitationUrl) ||
    ""
  );
};

const getSurahAudioDuration = (surah) => {
  const value = Number(surah?.audio?.duration ?? surah?.audioDuration ?? 0);

  return Number.isFinite(value) && value > 0 ? value : 0;
};

const getSurahAudioReciter = (surah) => {
  return getText(surah?.audio?.reciter) || getText(surah?.reciter) || "";
};

// ------------------------------------------------------------
// Ayah timing helpers
// ------------------------------------------------------------

const getAyahStartTime = (ayah) => {
  const value = Number(ayah?.startTime ?? 0);

  return Number.isFinite(value) && value >= 0 ? value : 0;
};

const getAyahEndTime = (ayah) => {
  const value = Number(ayah?.endTime ?? 0);

  return Number.isFinite(value) && value >= 0 ? value : 0;
};

const getWordTimings = (ayah) => {
  if (!Array.isArray(ayah?.words)) {
    return [];
  }

  return ayah.words
    .map((word, index) => {
      const startTime = Number(word?.startTime ?? word?.start ?? 0);

      const endTime = Number(word?.endTime ?? word?.end ?? 0);

      return {
        position: Number.isInteger(Number(word?.position))
          ? Number(word.position)
          : index + 1,

        text: getText(word?.text) || getText(word?.word) || "",

        startTime: Number.isFinite(startTime) ? Math.max(0, startTime) : 0,

        endTime: Number.isFinite(endTime) ? Math.max(0, endTime) : 0,
      };
    })
    .filter((word) => word.text);
};

const hasAyahTiming = (ayah) => {
  const startTime = getAyahStartTime(ayah);
  const endTime = getAyahEndTime(ayah);

  return endTime > startTime;
};

const hasWordTiming = (ayah) => {
  return getWordTimings(ayah).length > 0;
};

const formatTime = (seconds) => {
  const value = Number(seconds);

  if (!Number.isFinite(value) || value < 0) {
    return "0:00";
  }

  const minutes = Math.floor(value / 60);

  const remainingSeconds = Math.floor(value % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

// ------------------------------------------------------------
// Reading settings (font size steps, quran.com-style)
// ------------------------------------------------------------

const FONT_SIZE_STEPS = [
  "text-xl sm:text-2xl",
  "text-2xl sm:text-3xl",
  "text-3xl sm:text-4xl",
  "text-4xl sm:text-5xl",
];

const DEFAULT_FONT_STEP = 1;

// ------------------------------------------------------------
// Word-by-word audio (same source quran.com uses)
// File format: SSS_AAA_WWW.mp3  (surah_ayah_word, zero padded)
// ------------------------------------------------------------

const WORD_AUDIO_BASE = "https://audio.qurancdn.com/wbw/";

const pad3 = (value) => String(value).padStart(3, "0");

const getWordAudioUrl = (surahNo, ayahNo, wordNo) => {
  return `${WORD_AUDIO_BASE}${pad3(surahNo)}_${pad3(ayahNo)}_${pad3(wordNo)}.mp3`;
};

// ------------------------------------------------------------
// Component
// ------------------------------------------------------------

export default function SurahDetails() {
  const { surahId } = useParams();

  const numericSurahId = Number(surahId);

  const validSurahId =
    Number.isInteger(numericSurahId) &&
    numericSurahId >= 1 &&
    numericSurahId <= 114;

  // ----------------------------------------------------------
  // API
  // ----------------------------------------------------------

  const {
    data: surah,
    loading,
    error,
  } = useAsync(
    () => (validSurahId ? getSurah(numericSurahId) : Promise.resolve(null)),
    [numericSurahId, validSurahId],
  );

  /*
   * PAGINATION FIX:
   * Load ALL pages of verses, not only the first page.
   */
  const {
    data: verses,
    loading: versesLoading,
    error: versesError,
  } = useAsync(
    () =>
      validSurahId
        ? fetchAllPages((params) => getVerses(numericSurahId, params))
        : Promise.resolve([]),
    [numericSurahId, validSurahId],
  );

  /*
   * PAGINATION FIX:
   * Previous / Next navigation needs the full Surah list.
   */
  const { data: allSurahs } = useAsync(
    () => fetchAllPages((params) => getSurahs(params)),
    [],
  );

  // ----------------------------------------------------------
  // Audio state
  // ----------------------------------------------------------

  const audioRef = useRef(null);

  const [playingAyahId, setPlayingAyahId] = useState(null);

  const [activeWordIndex, setActiveWordIndex] = useState(-1);

  const [currentTime, setCurrentTime] = useState(0);

  const [isSurahPlaying, setIsSurahPlaying] = useState(false);

  const [audioError, setAudioError] = useState("");

  const [audioLoading, setAudioLoading] = useState(false);

  const [audioDuration, setAudioDuration] = useState(0);

  // ----------------------------------------------------------
  // Reading settings state
  // ----------------------------------------------------------

  const [showSettings, setShowSettings] = useState(false);

  const [fontStep, setFontStep] = useState(DEFAULT_FONT_STEP);

  const [showTranslation, setShowTranslation] = useState(true);

  const [showTransliteration, setShowTransliteration] = useState(true);

  const [autoScroll, setAutoScroll] = useState(true);

  // ----------------------------------------------------------
  // Verse refs for auto-scroll
  // ----------------------------------------------------------

  const verseRefs = useRef({});

  // ----------------------------------------------------------
  // Single word audio (separate from the Surah recitation)
  // ----------------------------------------------------------

  const wordAudioRef = useRef(null);

  const [playingWordKey, setPlayingWordKey] = useState(null);

  const stopWordAudio = useCallback(() => {
    const wordAudio = wordAudioRef.current;

    if (wordAudio) {
      wordAudio.onended = null;
      wordAudio.onerror = null;
      wordAudio.pause();
      wordAudioRef.current = null;
    }

    setPlayingWordKey(null);
  }, []);

  // ----------------------------------------------------------
  // Normalized values
  // ----------------------------------------------------------

  const surahNumber = getNumber(surah) ?? numericSurahId;

  const displayName = getDisplayName(surah);

  const englishName = getEnglishName(surah);

  const arabicName = getArabicName(surah);

  const verseCount = getVerseCount(surah);

  const surahType = getSurahType(surah);

  const surahAudioUrl = getSurahAudioUrl(surah);

  const storedSurahAudioDuration = getSurahAudioDuration(surah);

  const reciter = getSurahAudioReciter(surah);

  const normalizedSurahs = useMemo(() => {
    if (!Array.isArray(allSurahs)) {
      return [];
    }

    return [...allSurahs].sort(
      (a, b) => (getNumber(a) ?? 999) - (getNumber(b) ?? 999),
    );
  }, [allSurahs]);

  const currentSurahIndex = normalizedSurahs.findIndex(
    (item) => getNumber(item) === surahNumber,
  );

  const prev =
    currentSurahIndex > 0 ? normalizedSurahs[currentSurahIndex - 1] : null;

  const next =
    currentSurahIndex >= 0 && currentSurahIndex < normalizedSurahs.length - 1
      ? normalizedSurahs[currentSurahIndex + 1]
      : null;

  /*
   * Sorted by ayah number so merged pages are always in order.
   */
  const normalizedVerses = useMemo(() => {
    if (!Array.isArray(verses)) {
      return [];
    }

    return verses
      .map((ayah, index) => ({ ayah, index }))
      .sort(
        (a, b) =>
          getAyahNumber(a.ayah, a.index) - getAyahNumber(b.ayah, b.index),
      )
      .map((entry) => entry.ayah);
  }, [verses]);

  // ----------------------------------------------------------
  // Recitation availability
  // ----------------------------------------------------------

  const hasRecitation = Boolean(surahAudioUrl);

  // eslint-disable-next-line no-unused-vars
  const hasTimingData = useMemo(() => {
    return normalizedVerses.some((ayah) => hasAyahTiming(ayah));
  }, [normalizedVerses]);

  // ----------------------------------------------------------
  // Basmala
  // ----------------------------------------------------------

  const showBasmala = surah && surahNumber !== 1 && surahNumber !== 9;

  // ----------------------------------------------------------
  // SEO
  // ----------------------------------------------------------

  useSEO({
    title: surah ? `Surah ${displayName} — ${englishName}` : "Surah",

    description: surah
      ? `Read Surah ${displayName} (${englishName})${
          verseCount !== null ? ` — ${verseCount} verses` : ""
        }${surahType ? `, ${surahType}` : ""}.`
      : "Read Quran Surah.",
  });

  // ----------------------------------------------------------
  // Load Surah audio when Surah changes
  // ----------------------------------------------------------

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    stopWordAudio();

    audio.pause();

    audio.currentTime = 0;

    setCurrentTime(0);
    setPlayingAyahId(null);
    setActiveWordIndex(-1);
    setIsSurahPlaying(false);
    setAudioError("");
    setAudioDuration(storedSurahAudioDuration || 0);

    if (!surahAudioUrl) {
      audio.removeAttribute("src");
      audio.load();
      return;
    }

    audio.src = surahAudioUrl;
    audio.load();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahAudioUrl, numericSurahId]);

  // ----------------------------------------------------------
  // Audio cleanup
  // ----------------------------------------------------------

  useEffect(() => {
    return () => {
      if (wordAudioRef.current) {
        wordAudioRef.current.pause();
      }

      const audio = audioRef.current;

      if (!audio) {
        return;
      }

      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);

  // ----------------------------------------------------------
  // Find Ayah index
  // ----------------------------------------------------------

  const findAyahIndex = useCallback(
    (ayahId) => {
      return normalizedVerses.findIndex(
        (ayah, index) => getAyahId(ayah, index) === ayahId,
      );
    },
    [normalizedVerses],
  );

  // ----------------------------------------------------------
  // Find current Ayah from audio time
  // ----------------------------------------------------------

  const findAyahIndexAtTime = useCallback(
    (time) => {
      const value = Number(time);

      if (!Number.isFinite(value)) {
        return -1;
      }

      /*
       * Prefer the Ayah whose timing contains
       * the current audio time.
       */
      const exactIndex = normalizedVerses.findIndex((ayah) => {
        const start = getAyahStartTime(ayah);

        const end = getAyahEndTime(ayah);

        return end > start && value >= start && value < end;
      });

      if (exactIndex >= 0) {
        return exactIndex;
      }

      /*
       * If we are in a small gap between
       * timing ranges, use the latest Ayah
       * that has already started.
       */
      let latestIndex = -1;
      let latestStart = -1;

      normalizedVerses.forEach((ayah, index) => {
        const start = getAyahStartTime(ayah);

        const end = getAyahEndTime(ayah);

        if (end > start && start <= value && start >= latestStart) {
          latestStart = start;
          latestIndex = index;
        }
      });

      return latestIndex;
    },
    [normalizedVerses],
  );

  // ----------------------------------------------------------
  // Update active word
  // ----------------------------------------------------------

  const updateActiveWord = useCallback((time, ayah) => {
    const words = getWordTimings(ayah);

    if (!words.length) {
      setActiveWordIndex(-1);
      return;
    }

    const index = words.findIndex(
      (word) => time >= word.startTime && time < word.endTime,
    );

    setActiveWordIndex(index);
  }, []);

  // ----------------------------------------------------------
  // Update current Ayah + word from time
  // ----------------------------------------------------------

  const syncPlaybackPosition = useCallback(
    (time) => {
      const index = findAyahIndexAtTime(time);

      if (index < 0) {
        setPlayingAyahId(null);
        setActiveWordIndex(-1);
        return;
      }

      const ayah = normalizedVerses[index];

      const ayahId = getAyahId(ayah, index);

      setPlayingAyahId(ayahId);

      /*
       * Word timings are relative to
       * the complete Surah audio.
       */
      updateActiveWord(time, ayah);
    },
    [findAyahIndexAtTime, normalizedVerses, updateActiveWord],
  );

  // ----------------------------------------------------------
  // Seek to Surah position
  // ----------------------------------------------------------

  const seekTo = useCallback(
    async (time, { autoplay = true } = {}) => {
      const audio = audioRef.current;

      if (!audio) {
        return false;
      }

      if (!surahAudioUrl) {
        setAudioError("Recitation audio is not available for this Surah yet.");

        return false;
      }

      const target = Math.max(0, Number(time) || 0);

      try {
        setAudioError("");

        /*
         * If metadata has not loaded yet,
         * make sure the correct source exists.
         */
        const currentSource = audio.getAttribute("src");

        if (currentSource !== surahAudioUrl) {
          audio.src = surahAudioUrl;

          audio.load();
        }

        setAudioLoading(true);

        /*
         * currentTime can only be assigned
         * reliably after metadata is available.
         */
        if (audio.readyState === 0) {
          await new Promise((resolve, reject) => {
            const handleLoaded = () => {
              cleanup();
              resolve();
            };

            const handleError = () => {
              cleanup();
              reject(new Error("Unable to load Surah audio."));
            };

            const cleanup = () => {
              audio.removeEventListener("loadedmetadata", handleLoaded);

              audio.removeEventListener("error", handleError);
            };

            audio.addEventListener("loadedmetadata", handleLoaded, {
              once: true,
            });

            audio.addEventListener("error", handleError, {
              once: true,
            });

            audio.load();
          });
        }

        const duration = Number(audio.duration);

        const safeTarget =
          Number.isFinite(duration) && duration > 0
            ? Math.min(target, Math.max(0, duration - 0.05))
            : target;

        audio.currentTime = safeTarget;

        setCurrentTime(safeTarget);

        syncPlaybackPosition(safeTarget);

        if (autoplay) {
          await audio.play();

          setIsSurahPlaying(true);
        }

        return true;
      } catch (error) {
        setAudioError(error?.message || "Unable to play Surah audio.");

        setIsSurahPlaying(false);

        return false;
      } finally {
        setAudioLoading(false);
      }
    },
    [surahAudioUrl, syncPlaybackPosition],
  );

  // ----------------------------------------------------------
  // Play / pause complete Surah
  // ----------------------------------------------------------

  const toggleSurahPlayback = useCallback(async () => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    if (!surahAudioUrl) {
      setAudioError("Recitation audio is not available for this Surah yet.");

      return;
    }

    if (!audio.paused) {
      audio.pause();
      setIsSurahPlaying(false);
      return;
    }

    try {
      setAudioError("");

      /*
       * If audio has already reached the end,
       * start again from Ayah 1.
       */
      if (
        Number.isFinite(audio.duration) &&
        audio.currentTime >= audio.duration - 0.1
      ) {
        audio.currentTime = 0;
        setCurrentTime(0);

        syncPlaybackPosition(0);
      }

      await audio.play();

      setIsSurahPlaying(true);
    } catch (error) {
      setAudioError(error?.message || "Unable to play Surah audio.");

      setIsSurahPlaying(false);
    }
  }, [surahAudioUrl, syncPlaybackPosition]);

  // ----------------------------------------------------------
  // Play specific Ayah from its timestamp
  // ----------------------------------------------------------

  const playAyah = useCallback(
    async (ayah, index) => {
      if (!surahAudioUrl) {
        return;
      }

      const start = getAyahStartTime(ayah);

      const ayahId = getAyahId(ayah, index);

      /*
       * If this Ayah is currently selected,
       * clicking its button toggles play/pause.
       */
      if (playingAyahId === ayahId) {
        const audio = audioRef.current;

        if (!audio) {
          return;
        }

        if (audio.paused) {
          try {
            await audio.play();
            setIsSurahPlaying(true);
          } catch (error) {
            setAudioError(error?.message || "Unable to resume audio.");
          }
        } else {
          audio.pause();
          setIsSurahPlaying(false);
        }

        return;
      }

      await seekTo(start, {
        autoplay: true,
      });
    },
    [playingAyahId, seekTo, surahAudioUrl],
  );

  // ----------------------------------------------------------
  // Word click → seek same Surah audio
  // ----------------------------------------------------------

  const handleWordClick = useCallback(
    async (ayah, index, word) => {
      const ayahNumber = getAyahNumber(ayah, index);

      const url = getWordAudioUrl(surahNumber, ayahNumber, word?.position);

      const key = `${getAyahId(ayah, index)}-${word?.position}`;

      /*
       * Word click plays ONLY this word's own audio
       * (loaded from the internet). Pause the Surah
       * recitation so the two never overlap.
       */
      const mainAudio = audioRef.current;

      if (mainAudio && !mainAudio.paused) {
        mainAudio.pause();
        setIsSurahPlaying(false);
      }

      // Stop any previous word that is still playing.
      stopWordAudio();

      setAudioError("");

      const wordAudio = new Audio(url);

      wordAudioRef.current = wordAudio;

      setPlayingWordKey(key);

      const finish = () => {
        if (wordAudioRef.current === wordAudio) {
          wordAudioRef.current = null;
          setPlayingWordKey(null);
        }
      };

      wordAudio.onended = finish;

      wordAudio.onerror = () => {
        finish();
        setAudioError(
          "Word audio could not be loaded. Please check your internet connection.",
        );
      };

      try {
        await wordAudio.play();
      } catch (error) {
        finish();

        if (error?.name !== "AbortError") {
          setAudioError("Word audio could not be played.");
        }
      }
    },
    [stopWordAudio, surahNumber],
  );

  // ----------------------------------------------------------
  // Previous Ayah
  // ----------------------------------------------------------

  const playPreviousAyah = useCallback(async () => {
    if (!normalizedVerses.length) {
      return;
    }

    const audio = audioRef.current;

    const currentTimeValue = audio?.currentTime ?? currentTime;

    let currentIndex = findAyahIndexAtTime(currentTimeValue);

    if (currentIndex < 0 && playingAyahId) {
      currentIndex = findAyahIndex(playingAyahId);
    }

    if (currentIndex < 0) {
      await seekTo(0, {
        autoplay: true,
      });

      return;
    }

    const previousIndex = Math.max(0, currentIndex - 1);

    const previousAyah = normalizedVerses[previousIndex];

    const start = getAyahStartTime(previousAyah);

    await seekTo(start, {
      autoplay: true,
    });
  }, [
    currentTime,
    findAyahIndex,
    findAyahIndexAtTime,
    normalizedVerses,
    playingAyahId,
    seekTo,
  ]);

  // ----------------------------------------------------------
  // Next Ayah
  // ----------------------------------------------------------

  const playNextAyah = useCallback(async () => {
    if (!normalizedVerses.length) {
      return;
    }

    const audio = audioRef.current;

    const currentTimeValue = audio?.currentTime ?? currentTime;

    let currentIndex = findAyahIndexAtTime(currentTimeValue);

    if (currentIndex < 0 && playingAyahId) {
      currentIndex = findAyahIndex(playingAyahId);
    }

    if (currentIndex < 0) {
      await seekTo(0, {
        autoplay: true,
      });

      return;
    }

    const nextIndex = currentIndex + 1;

    if (nextIndex >= normalizedVerses.length) {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }

      setCurrentTime(0);
      setPlayingAyahId(null);
      setActiveWordIndex(-1);
      setIsSurahPlaying(false);

      return;
    }

    const nextAyah = normalizedVerses[nextIndex];

    const start = getAyahStartTime(nextAyah);

    await seekTo(start, {
      autoplay: true,
    });
  }, [
    currentTime,
    findAyahIndex,
    findAyahIndexAtTime,
    normalizedVerses,
    playingAyahId,
    seekTo,
  ]);

  // ----------------------------------------------------------
  // Audio events
  // ----------------------------------------------------------

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return undefined;
    }

    const handleTimeUpdate = () => {
      const time = audio.currentTime || 0;

      setCurrentTime(time);

      syncPlaybackPosition(time);
    };

    const handlePlay = () => {
      stopWordAudio();
      setAudioError("");
      setIsSurahPlaying(true);

      const time = audio.currentTime || 0;

      syncPlaybackPosition(time);
    };

    const handlePause = () => {
      setIsSurahPlaying(false);
    };

    const handleLoadedMetadata = () => {
      const duration = Number(audio.duration);

      if (Number.isFinite(duration) && duration > 0) {
        setAudioDuration(duration);
      } else {
        setAudioDuration(storedSurahAudioDuration || 0);
      }

      setAudioLoading(false);

      syncPlaybackPosition(audio.currentTime || 0);
    };

    const handleDurationChange = () => {
      const duration = Number(audio.duration);

      if (Number.isFinite(duration) && duration > 0) {
        setAudioDuration(duration);
      }
    };

    // -----------------------------------------------------
    // Ended: stop cleanly at end of Surah.
    // -----------------------------------------------------

    const handleEnded = async () => {
      setCurrentTime(0);
      setPlayingAyahId(null);
      setActiveWordIndex(-1);
      setIsSurahPlaying(false);
    };

    const handleError = () => {
      setAudioLoading(false);

      setAudioError("This recitation audio could not be loaded.");

      setIsSurahPlaying(false);
    };

    const handleLoadStart = () => {
      setAudioLoading(true);
    };

    const handleCanPlay = () => {
      setAudioLoading(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("loadstart", handleLoadStart);
    audio.addEventListener("canplay", handleCanPlay);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("loadstart", handleLoadStart);
      audio.removeEventListener("canplay", handleCanPlay);
    };
  }, [storedSurahAudioDuration, syncPlaybackPosition, stopWordAudio]);

  // ----------------------------------------------------------
  // Current Ayah index
  // ----------------------------------------------------------

  const currentAyahIndex = useMemo(() => {
    /*
     * Audio currentTime is the single source of truth.
     */
    return findAyahIndexAtTime(currentTime);
  }, [currentTime, findAyahIndexAtTime]);

  // ----------------------------------------------------------
  // Current Ayah
  // ----------------------------------------------------------

  const currentAyah =
    currentAyahIndex >= 0 ? normalizedVerses[currentAyahIndex] : null;

  // ----------------------------------------------------------
  // Auto-scroll to the currently playing Ayah
  // ----------------------------------------------------------

  useEffect(() => {
    if (!autoScroll || !isSurahPlaying || !playingAyahId) {
      return;
    }

    const node = verseRefs.current[playingAyahId];

    if (node) {
      node.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [playingAyahId, isSurahPlaying, autoScroll]);

  // ----------------------------------------------------------
  // Audio progress
  // ----------------------------------------------------------

  const effectiveAudioDuration = audioDuration || storedSurahAudioDuration || 0;

  const audioProgress =
    effectiveAudioDuration > 0
      ? Math.min(100, Math.max(0, (currentTime / effectiveAudioDuration) * 100))
      : 0;

  // ----------------------------------------------------------
  // Main Surah progress seek
  // ----------------------------------------------------------

  const handleProgressClick = useCallback(
    async (event) => {
      const audio = audioRef.current;

      if (!audio || !effectiveAudioDuration) {
        return;
      }

      const rect = event.currentTarget.getBoundingClientRect();

      if (!rect.width) {
        return;
      }

      const ratio = Math.min(
        1,
        Math.max(0, (event.clientX - rect.left) / rect.width),
      );

      const target = ratio * effectiveAudioDuration;

      await seekTo(target, {
        autoplay: !audio.paused,
      });
    },
    [effectiveAudioDuration, seekTo],
  );

  // ----------------------------------------------------------
  // Font size controls
  // ----------------------------------------------------------

  const arabicFontClass = FONT_SIZE_STEPS[fontStep];

  const increaseFont = () => {
    setFontStep((step) => Math.min(FONT_SIZE_STEPS.length - 1, step + 1));
  };

  const decreaseFont = () => {
    setFontStep((step) => Math.max(0, step - 1));
  };

  // ----------------------------------------------------------
  // Invalid route
  // ----------------------------------------------------------

  if (!validSurahId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={BookOpen}
          title="Invalid Surah number"
          description={`"${surahId}" is not a valid Surah number. The Quran contains 114 Surahs.`}
          action={
            <Button to="/quran/surahs" variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Surah index
            </Button>
          }
        />
      </div>
    );
  }

  // ----------------------------------------------------------
  // Loading
  // ----------------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-8 w-8 text-brand-600" />

          <p className="text-sm text-muted">Loading Surah…</p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------
  // Error
  // ----------------------------------------------------------

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <ErrorState
          title="Could not load this Surah"
          description={
            error?.message ||
            "An error occurred while loading the Surah. Please try again."
          }
          action={
            <Button to="/quran/surahs" variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Surah index
            </Button>
          }
        />
      </div>
    );
  }

  // ----------------------------------------------------------
  // Not found
  // ----------------------------------------------------------

  if (!surah) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={BookOpen}
          title="Surah not found"
          description={`We could not find a Surah with the number "${surahId}". The Quran contains 114 Surahs.`}
          action={
            <Button to="/quran/surahs" variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Surah index
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <>
      {/* Hidden single Surah audio element */}
      <audio
        ref={audioRef}
        preload="metadata"
        className="hidden"
        aria-hidden="true"
      />

      {/* =====================================================
          PAGE HEADER
      ====================================================== */}

      <PageHeader
        title={`Surah ${displayName}`}
        description={[
          englishName,
          verseCount !== null ? `${verseCount} verses` : null,
          surahType || null,
        ]
          .filter(Boolean)
          .join(" · ")}
      >
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Quran", to: "/quran" },
            { label: "Surahs", to: "/quran/surahs" },
            { label: displayName },
          ]}
        />
      </PageHeader>

      {/* =====================================================
          MAIN
      ====================================================== */}

      <section
        className={`py-14 sm:py-16 ${hasRecitation ? "pb-28 sm:pb-28" : ""}`}
        aria-label="Surah details"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* =================================================
              SURAH HEADER CARD
          ================================================== */}

          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-brand-950 p-8 pattern-stars-light sm:p-12">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full border border-white/5"
                aria-hidden="true"
              />

              <div className="relative flex flex-wrap items-start justify-between gap-8">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">
                    <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                    Surah {surahNumber} of 114
                  </p>

                  <h2 className="mt-3 font-display text-4xl font-semibold text-white sm:text-5xl">
                    {displayName}
                  </h2>

                  {englishName && (
                    <p className="mt-2 text-sm text-white/60">{englishName}</p>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    {surahType && <Badge variant="light">{surahType}</Badge>}

                    {verseCount !== null && (
                      <Badge variant="light">
                        {verseCount} {verseCount === 1 ? "verse" : "verses"}
                      </Badge>
                    )}

                    {hasRecitation && (
                      <Badge variant="light">
                        <Volume2 className="mr-1 h-3 w-3" aria-hidden="true" />
                        Recitation
                      </Badge>
                    )}
                  </div>
                </div>

                {arabicName && (
                  <p
                    className="font-arabic text-6xl leading-none text-gold-300 sm:text-7xl"
                    dir="rtl"
                    lang="ar"
                  >
                    {arabicName}
                  </p>
                )}
              </div>

              {showBasmala && basmala?.arabic && (
                <div className="relative mt-8 border-t border-white/10 pt-8 text-center">
                  <p
                    className="font-arabic text-3xl leading-loose text-white/90"
                    dir="rtl"
                    lang="ar"
                  >
                    {basmala.arabic}
                  </p>

                  {basmala?.translation && (
                    <p className="mt-2 text-xs text-white/50">
                      {basmala.translation}
                    </p>
                  )}
                </div>
              )}
            </div>
          </Reveal>

          {/* =================================================
              READING SETTINGS BAR
          ================================================== */}

          <Reveal delay={60}>
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <p className="text-xs font-medium text-muted">
                {hasRecitation
                  ? reciter
                    ? `Recitation by ${reciter}`
                    : "Recitation available"
                  : "No recitation uploaded for this Surah yet"}
              </p>

              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand-300 hover:text-brand-700"
                aria-expanded={showSettings}
                aria-label="Reading settings"
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                Settings
              </button>
            </div>

            {showSettings && (
              <div className="mt-2 rounded-2xl border border-line bg-white p-4">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <p className="text-sm font-semibold text-ink">
                    Reading settings
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="text-muted hover:text-ink"
                    aria-label="Close settings"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm text-ink">Arabic font size</span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={decreaseFont}
                      disabled={fontStep === 0}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition hover:border-brand-300 disabled:opacity-40"
                      aria-label="Decrease font size"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>

                    <span className="w-6 text-center text-xs text-muted">
                      {fontStep + 1}/{FONT_SIZE_STEPS.length}
                    </span>

                    <button
                      type="button"
                      onClick={increaseFont}
                      disabled={fontStep === FONT_SIZE_STEPS.length - 1}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition hover:border-brand-300 disabled:opacity-40"
                      aria-label="Increase font size"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <label className="mt-4 flex items-center justify-between">
                  <span className="text-sm text-ink">Show translation</span>
                  <input
                    type="checkbox"
                    checked={showTranslation}
                    onChange={(e) => setShowTranslation(e.target.checked)}
                    className="h-4 w-4 accent-brand-700"
                  />
                </label>

                <label className="mt-3 flex items-center justify-between">
                  <span className="text-sm text-ink">Show transliteration</span>
                  <input
                    type="checkbox"
                    checked={showTransliteration}
                    onChange={(e) => setShowTransliteration(e.target.checked)}
                    className="h-4 w-4 accent-brand-700"
                  />
                </label>

                <label className="mt-3 flex items-center justify-between">
                  <span className="text-sm text-ink">
                    Auto-scroll while playing
                  </span>
                  <input
                    type="checkbox"
                    checked={autoScroll}
                    onChange={(e) => setAutoScroll(e.target.checked)}
                    className="h-4 w-4 accent-brand-700"
                  />
                </label>
              </div>
            )}
          </Reveal>

          {/* =================================================
              VERSES
          ================================================== */}

          <div className="mt-10">
            <div className="flex items-center gap-3">
              <List className="h-5 w-5 text-brand-700" aria-hidden="true" />

              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Verses
                </h2>

                {verseCount !== null && (
                  <p className="mt-0.5 text-xs text-muted">
                    {verseCount} {verseCount === 1 ? "verse" : "verses"}
                  </p>
                )}
              </div>
            </div>

            {versesLoading && (
              <div className="flex min-h-[300px] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Spinner className="h-7 w-7 text-brand-600" />
                  <p className="text-sm text-muted">Loading verses…</p>
                </div>
              </div>
            )}

            {!versesLoading && versesError && (
              <div className="mt-6">
                <ErrorState
                  title="Could not load verses"
                  description={
                    versesError?.message ||
                    "The Quran text could not be loaded right now."
                  }
                  action={
                    <Button
                      variant="outline"
                      onClick={() => window.location.reload()}
                    >
                      Reload page
                    </Button>
                  }
                />
              </div>
            )}

            {!versesLoading && !versesError && normalizedVerses.length > 0 && (
              <ol className="mt-6 space-y-3">
                {normalizedVerses.map((verse, index) => {
                  const number = getAyahNumber(verse, index);

                  const id = getAyahId(verse, index);

                  const arabic = getAyahArabic(verse);

                  const transliteration = getAyahTransliteration(verse);

                  const englishTranslation = getAyahEnglishTranslation(verse);

                  const words = getWordTimings(verse);

                  const isCurrentAyah = playingAyahId === id;

                  const isPlaying = isCurrentAyah && isSurahPlaying;

                  return (
                    <Reveal key={id} delay={Math.min(index * 20, 250)}>
                      <li
                        ref={(node) => {
                          verseRefs.current[id] = node;
                        }}
                        className={[
                          "scroll-mt-24 rounded-2xl border bg-white p-5 transition-all duration-300 sm:p-6",
                          isCurrentAyah
                            ? "border-brand-400 bg-brand-50/40 shadow-[0_12px_36px_-18px_rgba(13,42,36,0.35)]"
                            : "border-line hover:border-brand-200",
                        ].join(" ")}
                      >
                        <div className="flex items-start gap-4">
                          {/* AYAH NUMBER / PLAY TOGGLE */}

                          <button
                            type="button"
                            onClick={() => playAyah(verse, index)}
                            disabled={!hasRecitation}
                            className="group relative flex h-10 w-10 shrink-0 items-center justify-center font-display text-xs font-semibold text-brand-800 disabled:cursor-default"
                            aria-label={
                              isPlaying
                                ? `Pause Ayah ${number}`
                                : `Play Ayah ${number}`
                            }
                          >
                            <svg
                              viewBox="0 0 40 40"
                              className="absolute inset-0 h-full w-full"
                              aria-hidden="true"
                              focusable="false"
                            >
                              <path
                                d="M20 3l4.5 9L34 14.5 26 20l-1.5 11L20 37l-4.5-6L14 20 6 14.5 15.5 12z"
                                fill="none"
                                strokeWidth="1.5"
                                className={
                                  isCurrentAyah
                                    ? "stroke-brand-500"
                                    : "stroke-gold-400"
                                }
                              />
                            </svg>

                            {hasRecitation ? (
                              <span className="relative z-10">
                                {isPlaying ? (
                                  <Pause className="h-3.5 w-3.5" />
                                ) : (
                                  <span className="group-hover:hidden">
                                    {number}
                                  </span>
                                )}
                                {!isPlaying && hasRecitation && (
                                  <Play className="hidden h-3.5 w-3.5 group-hover:block" />
                                )}
                              </span>
                            ) : (
                              <span className="relative z-10">{number}</span>
                            )}
                          </button>

                          {/* AYAH CONTENT */}

                          <div className="min-w-0 flex-1">
                            {arabic && (
                              <div className="text-right" dir="rtl" lang="ar">
                                {words.length > 0 ? (
                                  <p
                                    className={`font-arabic leading-[2.4] text-ink ${arabicFontClass}`}
                                  >
                                    {words.map((word, wordIndex) => {
                                      const isWordPlaying =
                                        playingWordKey ===
                                        `${id}-${word.position}`;

                                      const isActive =
                                        isWordPlaying ||
                                        (isCurrentAyah &&
                                          activeWordIndex === wordIndex &&
                                          isSurahPlaying);

                                      return (
                                        <button
                                          key={`${id}-word-${word.position}`}
                                          type="button"
                                          onClick={() =>
                                            handleWordClick(verse, index, word)
                                          }
                                          className={[
                                            // No background / no box: only the letters change color
                                            "mx-0.5 bg-transparent px-0.5 transition-colors duration-150",
                                            "cursor-pointer hover:text-gold-500",
                                            isActive
                                              ? "text-gold-500"
                                              : "text-ink",
                                          ].join(" ")}
                                          aria-label={`Play from word ${word.position} of Ayah ${number}`}
                                        >
                                          {word.text}
                                        </button>
                                      );
                                    })}
                                  </p>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!hasRecitation}
                                    onClick={() => playAyah(verse, index)}
                                    className={[
                                      `w-full text-right font-arabic leading-[2.3] text-ink ${arabicFontClass}`,
                                      hasRecitation
                                        ? "cursor-pointer transition-colors hover:text-gold-500"
                                        : "cursor-default",
                                    ].join(" ")}
                                    aria-label={`Play Ayah ${number}`}
                                  >
                                    {arabic}
                                  </button>
                                )}
                              </div>
                            )}

                            {/* small status row — no bulky per-ayah progress box */}

                            {hasRecitation &&
                              (isCurrentAyah || hasAyahTiming(verse)) && (
                                <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
                                  {isPlaying && (
                                    <span className="flex items-center gap-1 text-brand-700">
                                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-600" />
                                      Playing
                                    </span>
                                  )}

                                  {hasWordTiming(verse) && (
                                    <span>Word-by-word timing</span>
                                  )}
                                </div>
                              )}

                            {showTransliteration && transliteration && (
                              <div className="mt-4 border-t border-line pt-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
                                  Transliteration
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-ink">
                                  {transliteration}
                                </p>
                              </div>
                            )}

                            {showTranslation && englishTranslation && (
                              <div className="mt-3 border-t border-line pt-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                                  Translation
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-muted">
                                  {englishTranslation}
                                </p>
                              </div>
                            )}

                            {!arabic &&
                              !transliteration &&
                              !englishTranslation && (
                                <p className="text-sm italic text-muted">
                                  No text available for this Ayah.
                                </p>
                              )}
                          </div>
                        </div>
                      </li>
                    </Reveal>
                  );
                })}
              </ol>
            )}

            {!versesLoading &&
              !versesError &&
              normalizedVerses.length === 0 && (
                <div className="mt-6">
                  <EmptyState
                    icon={BookOpen}
                    title="No verses available"
                    description="This Surah was loaded successfully, but the Quran text API did not return any Ayahs."
                    action={
                      <Button to="/quran" variant="outline">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        Open Quran reader
                      </Button>
                    }
                  />
                </div>
              )}
          </div>

          {/* =================================================
              PREVIOUS / NEXT SURAH
          ================================================== */}

          <nav
            className="mt-12 flex items-stretch justify-between gap-4 border-t border-line pt-8"
            aria-label="Surah navigation"
          >
            {prev ? (
              <Link
                to={`/quran/${getNumber(prev)}`}
                className="group flex min-w-0 max-w-[48%] items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3.5 transition-all duration-300 hover:border-gold-300 hover:shadow-sm sm:px-5"
              >
                <ChevronLeft
                  className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider text-muted">
                    Previous
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-semibold text-ink">
                    {getNumber(prev)}. {getDisplayName(prev)}
                  </span>
                </span>
              </Link>
            ) : (
              <span />
            )}

            {next ? (
              <Link
                to={`/quran/${getNumber(next)}`}
                className="group flex min-w-0 max-w-[48%] items-center justify-end gap-2 rounded-2xl border border-line bg-white px-4 py-3.5 text-right transition-all duration-300 hover:border-gold-300 hover:shadow-sm sm:px-5"
              >
                <span className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider text-muted">
                    Next
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-semibold text-ink">
                    {getNumber(next)}. {getDisplayName(next)}
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <div className="mt-6 flex justify-center">
            <Button to="/quran/surahs" variant="outline">
              <List className="h-4 w-4" aria-hidden="true" />
              Back to Surah index
            </Button>
          </div>
        </div>
      </section>

      {/* =====================================================
          STICKY BOTTOM PLAYER (quran.com-style persistent bar)
      ====================================================== */}

      {hasRecitation && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
          <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6 lg:px-8">
            {/* progress */}
            <button
              type="button"
              onClick={handleProgressClick}
              className="group mb-2 block w-full cursor-pointer"
              aria-label="Seek through Surah recitation"
            >
              <div className="relative h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-brand-700 transition-[width] duration-100"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={playPreviousAyah}
                disabled={normalizedVerses.length === 0}
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous Ayah"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleSurahPlayback}
                disabled={audioLoading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={
                  isSurahPlaying ? "Pause recitation" : "Play recitation"
                }
              >
                {audioLoading ? (
                  <Spinner className="h-5 w-5 text-white" />
                ) : isSurahPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={playNextAyah}
                disabled={normalizedVerses.length === 0}
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next Ayah"
              >
                <SkipForward className="h-4 w-4" />
              </button>

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">
                  {currentAyahIndex >= 0
                    ? `Ayah ${getAyahNumber(currentAyah, currentAyahIndex)} · Surah ${displayName}`
                    : `Surah ${displayName}`}
                </p>

                <p className="text-[11px] text-muted">
                  {formatTime(currentTime)} /{" "}
                  {formatTime(effectiveAudioDuration)}
                </p>
              </div>

              {reciter && (
                <span className="hidden shrink-0 truncate text-[11px] text-muted sm:block">
                  {reciter}
                </span>
              )}
            </div>

            {audioError && (
              <p className="mt-2 text-[11px] text-red-600">{audioError}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
