import { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Headphones,
  ListMusic,
  CloudDownload,
} from "lucide-react";

import { cn } from "../../utils/cn.js";
import { formatDuration, formatDate } from "../../utils/helpers.js";
import { Badge } from "../common/ui.jsx";

const getId = (lecture) => lecture?.id || lecture?._id;

const getDate = (lecture) =>
  lecture?.publishedAt || lecture?.date || lecture?.createdAt || null;

const getSpeaker = (lecture) => lecture?.speaker || lecture?.speakerName || "";

const getSeries = (lecture) => lecture?.series || lecture?.seriesName || "";

const getAudioUrl = (lecture) =>
  lecture?.audioUrl || lecture?.audio || lecture?.audio_url || null;

// ---------------------------------------------------------
// Seek bar
// ---------------------------------------------------------

function SeekBar({ current, duration, onSeek, className }) {
  const barRef = useRef(null);

  const seekFromEvent = (e) => {
    const rect = barRef.current?.getBoundingClientRect();

    if (!rect || !duration) return;

    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left) / rect.width),
    );

    onSeek(ratio * duration);
  };

  const pct = duration ? (current / duration) * 100 : 0;

  return (
    <div
      ref={barRef}
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={duration || 0}
      aria-valuenow={current}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          onSeek(Math.min(duration, current + 10));
        }

        if (e.key === "ArrowLeft") {
          onSeek(Math.max(0, current - 10));
        }
      }}
      onClick={seekFromEvent}
      className={cn(
        "group relative flex h-6 cursor-pointer items-center",
        className,
      )}
    >
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/15">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gold-400"
          style={{
            width: `${Math.min(100, Math.max(0, pct))}%`,
          }}
        />
      </div>

      <div
        className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-gold-400 opacity-0 shadow transition-opacity duration-200 group-hover:opacity-100"
        style={{
          left: `${Math.min(100, Math.max(0, pct))}%`,
        }}
        aria-hidden="true"
      />
    </div>
  );
}

// ---------------------------------------------------------
// Volume
// ---------------------------------------------------------

function VolumeControl({ volume, muted, onChange, onToggleMute }) {
  const barRef = useRef(null);

  const setFromEvent = (e) => {
    const rect = barRef.current?.getBoundingClientRect();

    if (!rect) return;

    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left) / rect.width),
    );

    onChange(ratio);
  };

  const pct = muted ? 0 : volume * 100;

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
      >
        {muted || volume === 0 ? (
          <VolumeX className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>

      <div
        ref={barRef}
        role="slider"
        aria-label="Volume"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        tabIndex={0}
        onClick={setFromEvent}
        className="group relative flex h-6 w-20 cursor-pointer items-center sm:w-24"
      >
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/70"
            style={{
              width: `${pct}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// Lecture Player
// ---------------------------------------------------------

export default function LecturePlayer({ lectures = [], initialId, className }) {
  const list = Array.isArray(lectures) ? lectures : [];

  const initialLectureId = initialId || getId(list[0]);

  const [currentId, setCurrentId] = useState(initialLectureId);

  const [playing, setPlaying] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);

  const [duration, setDuration] = useState(0);

  const [volume, setVolume] = useState(0.8);

  const [muted, setMuted] = useState(false);

  const [audioError, setAudioError] = useState(false);

  const audioRef = useRef(null);

  // -------------------------------------------------------
  // Current lecture
  // -------------------------------------------------------

  const current = useMemo(
    () => list.find((lecture) => getId(lecture) === currentId) || list[0],
    [list, currentId],
  );

  const currentIndex = list.findIndex(
    (lecture) => getId(lecture) === getId(current),
  );

  const audioUrl = getAudioUrl(current);

  const speaker = getSpeaker(current);

  const series = getSeries(current);

  const date = getDate(current);

  // -------------------------------------------------------
  // Sync initial ID when playlist changes
  // -------------------------------------------------------

  useEffect(() => {
    if (!list.length) return;

    const exists = list.some((lecture) => getId(lecture) === currentId);

    if (!exists) {
      setCurrentId(initialId || getId(list[0]));
    }
  }, [list, currentId, initialId]);

  // -------------------------------------------------------
  // Reset player when lecture changes
  // -------------------------------------------------------

  useEffect(() => {
    const audio = audioRef.current;

    setCurrentTime(0);
    setDuration(Number(current?.duration) || 0);
    setAudioError(false);

    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;

    if (audioUrl) {
      audio.load();
    }

    setPlaying(false);
  }, [currentId, audioUrl, current]);

  // -------------------------------------------------------
  // Volume
  // -------------------------------------------------------

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // -------------------------------------------------------
  // Actual audio playback
  // -------------------------------------------------------

  const togglePlay = async () => {
    const audio = audioRef.current;

    if (!audio || !audioUrl) {
      setAudioError(true);
      return;
    }

    try {
      if (audio.paused) {
        await audio.play();
      } else {
        audio.pause();
      }
    } catch {
      setAudioError(true);
      setPlaying(false);
    }
  };

  const playTrack = async (id) => {
    if (id === currentId) {
      await togglePlay();
      return;
    }

    setCurrentId(id);

    // Playback starts after the new audio element/source loads.
    setTimeout(async () => {
      const audio = audioRef.current;

      if (!audio) return;

      try {
        await audio.play();
      } catch {
        // Browser may block autoplay.
        setPlaying(false);
      }
    }, 100);
  };

  // -------------------------------------------------------
  // Audio events
  // -------------------------------------------------------

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;

    if (!audio) return;

    const actualDuration = Number(audio.duration);

    if (Number.isFinite(actualDuration) && actualDuration > 0) {
      setDuration(actualDuration);
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;

    if (!audio) return;

    setCurrentTime(audio.currentTime);
  };

  const handlePlay = () => {
    setPlaying(true);
    setAudioError(false);
  };

  const handlePause = () => {
    setPlaying(false);
  };

  const handleEnded = () => {
    if (!list.length) return;

    const nextIndex = currentIndex + 1;

    if (nextIndex >= list.length) {
      setPlaying(false);
      setCurrentTime(0);
      return;
    }

    setCurrentId(getId(list[nextIndex]));
  };

  const handleAudioError = () => {
    setAudioError(true);
    setPlaying(false);
  };

  // -------------------------------------------------------
  // Seek
  // -------------------------------------------------------

  const seek = (time) => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.currentTime = time;
    setCurrentTime(time);
  };

  // -------------------------------------------------------
  // Previous / Next
  // -------------------------------------------------------

  const skip = (direction) => {
    if (!list.length) return;

    const nextIndex = (currentIndex + direction + list.length) % list.length;

    setCurrentId(getId(list[nextIndex]));
  };

  // -------------------------------------------------------
  // Empty state
  // -------------------------------------------------------

  if (!current) {
    return null;
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl bg-brand-950 text-white shadow-xl",
        className,
      )}
    >
      {/* Actual HTML audio */}
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handlePlay}
        onPause={handlePause}
        onEnded={handleEnded}
        onError={handleAudioError}
      />

      <div className="grid lg:grid-cols-5">
        {/* =================================================
            NOW PLAYING
        ================================================== */}

        <section
          className="p-6 sm:p-8 pattern-stars-light lg:col-span-3"
          aria-label="Now playing"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
              <Headphones className="h-5 w-5" aria-hidden="true" />
            </span>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                {playing ? "Now playing" : "Paused"}
              </p>

              <p className="text-xs text-white/50">Lecture audio</p>
            </div>
          </div>

          <h3 className="mt-6 font-display text-2xl font-semibold leading-snug sm:text-3xl">
            {current.title}
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Badge variant="gold">{current.category || "Lecture"}</Badge>

            <p className="text-sm text-white/60">
              {speaker}

              {speaker && date ? " · " : ""}

              {date ? formatDate(date, "short") : ""}
            </p>
          </div>

          {/* Audio error */}
          {audioError && (
            <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-xs text-red-200">
              Audio could not be loaded. Please check the lecture audio URL.
            </div>
          )}

          {/* No audio */}
          {!audioUrl && !audioError && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/50">
              Audio is not available for this lecture yet.
            </div>
          )}

          {/* Seek */}
          <div className="mt-8">
            <SeekBar current={currentTime} duration={duration} onSeek={seek} />

            <div className="mt-1 flex items-center justify-between text-xs text-white/50">
              <span>{formatDuration(currentTime)}</span>

              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-6 flex items-center justify-between gap-3">
            <VolumeControl
              volume={volume}
              muted={muted}
              onChange={(value) => {
                setVolume(value);
                setMuted(false);
              }}
              onToggleMute={() => setMuted((value) => !value)}
            />

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => skip(-1)}
                aria-label="Previous lecture"
                className="flex h-11 w-11 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pause lecture" : "Play lecture"}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-400 text-brand-950 transition-transform duration-200 hover:scale-105 active:scale-95"
              >
                {playing ? (
                  <Pause className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => skip(1)}
                aria-label="Next lecture"
                className="flex h-11 w-11 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <span className="hidden w-[104px] justify-end sm:flex">
              <CloudDownload
                className="h-5 w-5 text-white/30"
                aria-hidden="true"
              />
            </span>
          </div>

          {/* Current audio URL */}
          {audioUrl && (
            <p className="mt-4 break-all text-[10px] text-white/30">
              Audio source: {audioUrl}
            </p>
          )}
        </section>

        {/* =================================================
            PLAYLIST
        ================================================== */}

        <section
          className="border-t border-white/10 bg-brand-950/80 lg:col-span-2 lg:border-l lg:border-t-0"
          aria-label="Lecture playlist"
        >
          <header className="flex items-center justify-between px-6 pt-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white/90">
              <ListMusic className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Playlist
            </h3>

            <span className="text-xs text-white/40">
              {list.length} lectures
            </span>
          </header>

          <ul className="max-h-[380px] overflow-y-auto p-3">
            {list.map((lecture) => {
              const lectureId = getId(lecture);

              const isActive = lectureId === currentId;

              return (
                <li key={lectureId || lecture.title}>
                  <button
                    type="button"
                    onClick={() => playTrack(lectureId)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "group flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors",
                      isActive ? "bg-white/10" : "hover:bg-white/5",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors",
                        isActive
                          ? "bg-gold-400 text-brand-950"
                          : "bg-white/10 text-white/70",
                      )}
                    >
                      {isActive && playing ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play
                          className="ml-px h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-sm font-medium",
                          isActive ? "text-white" : "text-white/80",
                        )}
                      >
                        {lecture.title}
                      </span>

                      <span className="mt-0.5 block truncate text-xs text-white/45">
                        {getSpeaker(lecture)}

                        {getSpeaker(lecture) && lecture.duration ? " · " : ""}

                        {formatDuration(Number(lecture.duration) || 0)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
