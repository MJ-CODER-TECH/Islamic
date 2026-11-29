import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { cn } from "../../utils/cn.js";

/* ============================================================
   Helpers
   ============================================================ */

const getNumber = (surah) => {
  const value = Number(surah?.number ?? surah?.id ?? surah?._id);

  return Number.isInteger(value) ? value : null;
};

const getText = (value) => {
  return String(value ?? "").trim();
};

const getEnglishName = (surah) => {
  return getText(surah?.englishName) || getText(surah?.name) || "Surah";
};

const getArabicName = (surah) => {
  return getText(surah?.arabicName) || getText(surah?.arabic) || "";
};

const getDisplayName = (surah) => {
  return (
    getText(surah?.name) ||
    getText(surah?.transliteration) ||
    getEnglishName(surah)
  );
};

const getVerseCount = (surah) => {
  const value = Number(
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

/* ============================================================
   Component
   ============================================================ */

export default function SurahCard({ surah, index = 0 }) {
  const number = getNumber(surah);

  const displayName = getDisplayName(surah);

  const englishName = getEnglishName(surah);

  const arabicName = getArabicName(surah);

  const verseCount = getVerseCount(surah);

  const type = getSurahType(surah);

  /*
   * Backend's canonical public route is:
   *
   * /quran/:surahNumber
   *
   * Example:
   * /quran/1
   * /quran/114
   */
  const href = number !== null ? `/quran/${number}` : "/quran";

  const ariaLabel =
    number !== null
      ? `Read Surah ${number}, ${displayName}`
      : `Read ${displayName}`;

  return (
    <Link
      to={href}
      className="group flex min-w-0 items-center gap-4 rounded-2xl border border-line bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.25)] focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
      aria-label={ariaLabel}
    >
      {/* ======================================================
          Surah Number
      ======================================================= */}

      <span
        className="relative flex h-12 w-12 shrink-0 items-center justify-center font-display text-sm font-semibold text-brand-800"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 48 48"
          className="absolute inset-0 h-full w-full"
          focusable="false"
        >
          <path
            d="M24 3l5.5 11L41 17.5 30.5 24 24 45l-6.5-21L7 17.5 18.5 14z"
            fill="none"
            strokeWidth="1.5"
            className="stroke-gold-400"
          />
        </svg>

        <span className="relative z-10">{number ?? index + 1}</span>
      </span>

      {/* ======================================================
          Surah Information
      ======================================================= */}

      <span className="min-w-0 flex-1">
        {/* ----------------------------------------------------
            Name row
        ----------------------------------------------------- */}

        <span className="flex min-w-0 items-center justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-semibold text-ink transition-colors group-hover:text-brand-800">
            {displayName}
          </span>

          {arabicName && (
            <span
              className="shrink-0 font-arabic text-xl leading-none text-brand-800"
              dir="rtl"
              lang="ar"
            >
              {arabicName}
            </span>
          )}
        </span>

        {/* ----------------------------------------------------
            Metadata row
        ----------------------------------------------------- */}

        <span className="mt-2 flex min-w-0 items-center justify-between gap-3">
          <span className="min-w-0 truncate text-xs text-muted">
            {englishName}

            {verseCount !== null && (
              <>
                {" "}
                · {verseCount} {verseCount === 1 ? "verse" : "verses"}
              </>
            )}
          </span>

          {type && (
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                type === "Meccan"
                  ? "bg-brand-50 text-brand-700"
                  : type === "Medinan"
                    ? "bg-gold-100 text-gold-600"
                    : "bg-surface text-muted",
              )}
            >
              {type}
            </span>
          )}
        </span>
      </span>

      {/* ======================================================
          Arrow
      ======================================================= */}

      <ChevronRight
        className="h-4 w-4 shrink-0 text-line transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-brand-700"
        aria-hidden="true"
      />
    </Link>
  );
}
