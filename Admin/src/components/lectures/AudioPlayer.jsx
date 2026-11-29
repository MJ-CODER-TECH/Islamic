import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, RotateCcw } from "lucide-react";
import { formatDuration } from "../../utils/format";

/**
 * Reusable audio preview player used by Lectures and the Media library.
 * `src` may be a blob URL from the upload component or a future CDN URL.
 */
export function AudioPlayer({ src, title = "Audio preview", fallbackDuration = 0 }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(fallbackDuration);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    setPlaying(false);
    setCurrent(0);
  }, [src]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el || !src) return;
    if (playing) el.pause();
    else el.play();
    setPlaying(!playing);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={!src}
          aria-label={playing ? "Pause audio" : "Play audio"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-deep text-white transition hover:bg-forest disabled:opacity-40"
        >
          {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-forest-900">{title}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={current}
              onChange={(e) => {
                const v = Number(e.target.value);
                setCurrent(v);
                if (audioRef.current) audioRef.current.currentTime = v;
              }}
              className="h-1 flex-1 cursor-pointer accent-[#05603a]"
              aria-label="Seek audio"
            />
            <span className="shrink-0 text-[11px] tabular-nums text-slate-500">
              {formatDuration(current)} / {formatDuration(duration)}
            </span>
          </div>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <Volume2 size={15} className="text-slate-400" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              if (audioRef.current) audioRef.current.volume = v;
            }}
            className="h-1 w-16 cursor-pointer accent-[#05603a]"
            aria-label="Volume"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (audioRef.current) audioRef.current.currentTime = 0;
            setCurrent(0);
          }}
          className="rounded p-1.5 text-slate-400 transition hover:text-emerald-deep"
          aria-label="Restart audio"
        >
          <RotateCcw size={15} />
        </button>
      </div>
      {!src && (
        <p className="mt-2 text-xs text-slate-400">
          No audio file attached yet — upload a file to enable playback.
        </p>
      )}
      <audio
        ref={audioRef}
        src={src || undefined}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || fallbackDuration)}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />
    </div>
  );
}

export default AudioPlayer;
