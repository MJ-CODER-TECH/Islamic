import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  BookOpen,
  CalendarDays,
  Newspaper,
  Headphones,
  MapPin,
  CornerDownLeft,
  FileText,
  Image,
} from "lucide-react";

import { api, API_READY } from "../../services/api.js";
import { cn } from "../../utils/cn.js";
import { Spinner } from "./ui.jsx";

// Handles API response wrappers such as:
// { success: true, data: { content: [], news: [] } }
// and nested { data: { data: {...} } } responses.
function unwrapResponse(response) {
  let value = response;

  for (let i = 0; i < 3; i += 1) {
    if (
      value &&
      typeof value === "object" &&
      value.data &&
      typeof value.data === "object"
    ) {
      value = value.data;
    } else {
      break;
    }
  }

  return value || {};
}

function getId(item) {
  return String(item?._id || item?.id || item?.slug || Math.random());
}

function makeGroup(id, label, icon, items, mapper) {
  const matches = (Array.isArray(items) ? items : [])
    .slice(0, 4)
    .map(mapper)
    .filter(Boolean);

  return {
    id,
    label,
    icon,
    matches,
  };
}

function normalizeResults(response) {
  const data = unwrapResponse(response);
  const quran = data.quran || {};

  const groups = [
    makeGroup("surahs", "Quran — Surahs", BookOpen, quran.surahs, (item) => ({
      id: `surah-${item._id || item.number}`,
      title: `${item.number}. ${item.englishName || item.transliteration || "Surah"}`,
      subtitle: `${item.transliteration || item.englishName || ""} · ${item.totalAyahs || 0} verses`,
      arabic: item.arabicName,
      path: `/quran/${item.number}`,
    })),

    makeGroup("ayahs", "Quran — Ayahs", BookOpen, quran.ayahs, (item) => {
      const surah = item.surahId;

      if (!surah || typeof surah !== "object") return null;

      return {
        id: `ayah-${item._id || `${surah.number}-${item.ayahNumber}`}`,
        title: `${surah.englishName || surah.transliteration || `Surah ${surah.number}`} · Ayah ${item.ayahNumber}`,
        subtitle: item.translation || item.transliteration || "Quran verse",
        arabic: item.arabicText,
        path: `/quran/${surah.number}`,
      };
    }),

    makeGroup("events", "Events", CalendarDays, data.events, (item) => ({
      id: `event-${getId(item)}`,
      title: item.title,
      subtitle: [item.category, item.location || item.city]
        .filter(Boolean)
        .join(" · "),
      path: `/events/${item.slug || item._id || item.id}`,
    })),

    makeGroup("updates", "Updates", Newspaper, data.news, (item) => ({
      id: `news-${getId(item)}`,
      title: item.title,
      subtitle: item.category || item.excerpt || "",
      path: `/updates/${item.slug || item._id || item.id}`,
    })),

    makeGroup("lectures", "Lectures", Headphones, data.lectures, (item) => ({
      id: `lecture-${getId(item)}`,
      title: item.title,
      subtitle: [item.speaker, item.category].filter(Boolean).join(" · "),
      path: item.slug ? `/lectures/${item.slug}` : "/lectures",
    })),

    makeGroup("centers", "Centers", MapPin, data.centers, (item) => ({
      id: `center-${getId(item)}`,
      title: item.name,
      subtitle: [item.city, item.address].filter(Boolean).join(" · "),
      path: "/centers",
    })),

    makeGroup("content", "Islamic Content", FileText, data.content, (item) => ({
      id: `content-${getId(item)}`,
      title: item.title,
      subtitle: item.category || item.excerpt || "",
      path: `/content/${item.slug || item._id || item.id}`,
    })),

    makeGroup("media", "Media", Image, data.media, (item) => ({
      id: `media-${getId(item)}`,
      title: item.title || item.name || "Media",
      subtitle: item.category || item.type || "",
      path: `/media/${item._id || item.id}`,
    })),
  ];

  return groups.filter((group) => group.matches.length > 0);
}

export default function SearchModal({ open, onClose }) {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  // Reset search whenever the modal opens.
  useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setSearching(false);
      setError("");
    }
  }, [open]);

  // Escape key and background scroll handling.
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;

    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  // Actual backend search with debounce and request cancellation.
  useEffect(() => {
    if (!open) return undefined;

    const term = query.trim();

    if (term.length < 2) {
      setResults([]);
      setSearching(false);
      setError("");
      return undefined;
    }

    if (!API_READY) {
      setResults([]);
      setSearching(false);
      setError(
        "Backend URL is not configured. Please check VITE_API_BASE_URL.",
      );
      return undefined;
    }

    const controller = new AbortController();

    setSearching(true);
    setError("");

    const timeout = window.setTimeout(async () => {
      try {
        const response = await api.get(
          `/public/search?q=${encodeURIComponent(term)}&limit=4`,
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        setResults(normalizeResults(response));
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Global search failed:", err);

        setResults([]);
        setError("Unable to search right now. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, open]);

  const totalCount = results.reduce(
    (sum, group) => sum + group.matches.length,
    0,
  );

  const goTo = (path) => {
    if (!path) return;

    onClose();
    navigate(path);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center p-4 pt-[10vh] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Search the site"
    >
      <div
        className="absolute inset-0 bg-brand-950/55 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl animate-scale-in">
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />

          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Quran, events, updates, lectures, centers…"
            aria-label="Search query"
            className="w-full bg-transparent text-base text-ink placeholder:text-muted/60 focus:outline-none"
          />

          {searching ? (
            <Spinner className="text-brand-600" />
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-brand-50 hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Search results */}
        <div className="max-h-[55vh] overflow-y-auto p-3">
          {query.trim().length < 2 && (
            <div className="px-3 py-10 text-center">
              <p className="text-sm text-muted">
                Type at least two characters to search the website.
              </p>
            </div>
          )}

          {query.trim().length >= 2 && searching && totalCount === 0 && (
            <div className="px-3 py-8 text-center">
              <p className="text-sm text-muted">Searching database...</p>
            </div>
          )}

          {!searching && error && (
            <div className="px-3 py-10 text-center">
              <p className="font-display text-lg font-semibold text-ink">
                Search unavailable
              </p>
              <p className="mt-1 text-sm text-muted">{error}</p>
            </div>
          )}

          {!searching &&
            !error &&
            query.trim().length >= 2 &&
            totalCount === 0 && (
              <div className="px-3 py-10 text-center">
                <p className="font-display text-lg font-semibold text-ink">
                  No results found
                </p>
                <p className="mt-1 text-sm text-muted">
                  Try another term, for example “Kahf”, “Ramadan” or “Quran”.
                </p>
              </div>
            )}

          {results.map((group) => (
            <section key={group.id} className="mb-2 last:mb-0">
              <h3 className="flex items-center gap-2 px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                <group.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {group.label}
              </h3>

              <ul>
                {group.matches.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goTo(item.path)}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-brand-50",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">
                          {item.title}
                        </span>

                        <span className="block truncate text-xs text-muted">
                          {item.subtitle}
                        </span>
                      </span>

                      {item.arabic && (
                        <span
                          className="max-w-[40%] truncate font-arabic text-lg text-brand-700"
                          dir="rtl"
                          lang="ar"
                        >
                          {item.arabic}
                        </span>
                      )}

                      <CornerDownLeft
                        className="h-4 w-4 shrink-0 text-line transition-colors group-hover:text-brand-600"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-line bg-parchment px-5 py-3">
          <p className="text-xs text-muted">
            {totalCount > 0
              ? `${totalCount} result${totalCount === 1 ? "" : "s"}`
              : "Press Esc to close"}
          </p>

          <p className="text-xs text-muted">
            Press{" "}
            <kbd className="rounded border border-line bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold">
              Esc
            </kbd>{" "}
            to close
          </p>
        </div>
      </div>
    </div>
  );
}
