import { useEffect, useMemo, useState } from "react";
import { Search, LayoutGrid, X, SlidersHorizontal } from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";
import { getSurahs } from "../services/quranService.js";
import { useAsync } from "../hooks/useAsync.js";

import {
  PageHeader,
  Breadcrumb,
  Tabs,
  Pagination,
  Spinner,
  EmptyState,
  ErrorState,
  Button,
  Input,
  Reveal,
} from "../components/common/ui.jsx";

import SurahCard from "../components/quran/SurahCard.jsx";

const PAGE_SIZE = 24;

/* ============================================================
   Helpers
   ============================================================ */

const getSurahId = (surah) => {
  return surah?.id ?? surah?._id ?? surah?.number ?? null;
};

const getSurahNumber = (surah) => {
  const value = Number(surah?.number ?? surah?.id ?? surah?._id);

  return Number.isInteger(value) ? value : null;
};

const getText = (value) => {
  return String(value ?? "");
};

const normalizeText = (value) => {
  return getText(value).trim().toLowerCase();
};

const getSurahType = (surah) => {
  const type = getText(
    surah?.type ?? surah?.revelationType ?? surah?.revelation,
  ).trim();

  if (!type) {
    return "";
  }

  const normalized = type.toLowerCase();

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

  return type;
};

const getSurahName = (surah) => {
  return (
    surah?.name || surah?.englishName || `Surah ${getSurahNumber(surah) ?? ""}`
  );
};

const sortByNumber = (items) => {
  return [...items].sort((a, b) => {
    const aNumber = getSurahNumber(a) ?? 999;

    const bNumber = getSurahNumber(b) ?? 999;

    return aNumber - bNumber;
  });
};

/* ============================================================
   Page
   ============================================================ */

export default function Surahs() {
  useSEO({
    title: "Browse Surahs",
    description:
      "Browse all 114 Surahs of the Holy Quran. Search by Surah name, Arabic name, English name, number or revelation type.",
  });

  const { data: surahs, loading, error } = useAsync(() => getSurahs(), []);

  const [query, setQuery] = useState("");

  const [revelation, setRevelation] = useState("All");

  const [page, setPage] = useState(1);

  /* ==========================================================
     Normalize API data
     ========================================================== */

  const allSurahs = useMemo(() => {
    if (!Array.isArray(surahs)) {
      return [];
    }

    return sortByNumber(surahs);
  }, [surahs]);

  /* ==========================================================
     Filter
     ========================================================== */

  const filtered = useMemo(() => {
    const q = normalizeText(query);

    return allSurahs.filter((surah) => {
      const number = getSurahNumber(surah);

      const name = normalizeText(surah?.name);

      const englishName = normalizeText(surah?.englishName);

      const arabicName = getText(surah?.arabicName).trim();

      const transliteration = normalizeText(
        surah?.transliteration || surah?.transliterationName,
      );

      const meaning = normalizeText(
        surah?.meaning || surah?.englishMeaning || surah?.translation,
      );

      const type = getSurahType(surah);

      const numberText = number !== null ? String(number) : "";

      const matchesQuery =
        !q ||
        name.includes(q) ||
        englishName.includes(q) ||
        transliteration.includes(q) ||
        meaning.includes(q) ||
        arabicName.includes(query.trim()) ||
        numberText === q;

      const matchesType = revelation === "All" || type === revelation;

      return matchesQuery && matchesType;
    });
  }, [allSurahs, query, revelation]);

  /* ==========================================================
     Pagination
     ========================================================== */

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const safePage = Math.min(page, totalPages || 1);

  const startIndex = (safePage - 1) * PAGE_SIZE;

  const visible = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  /* ==========================================================
     Keep page valid when filters change
     ========================================================== */

  useEffect(() => {
    if (page > (totalPages || 1)) {
      setPage(totalPages || 1);
    }
  }, [page, totalPages]);

  /* ==========================================================
     Handlers
     ========================================================== */

  const updateQuery = (value) => {
    setQuery(value);
    setPage(1);
  };

  const updateTab = (tab) => {
    setRevelation(tab);
    setPage(1);
  };

  const clearFilters = () => {
    setQuery("");
    setRevelation("All");
    setPage(1);
  };

  const hasFilters = Boolean(query.trim()) || revelation !== "All";

  /* ==========================================================
     Render
     ========================================================== */

  return (
    <>
      {/* ======================================================
          Header
      ======================================================= */}

      <PageHeader
        title="Surah Index"
        description="All 114 Surahs of the Holy Quran, searchable by name, meaning or number."
      >
        <Breadcrumb
          items={[
            {
              label: "Home",
              to: "/",
            },
            {
              label: "Quran",
              to: "/quran",
            },
            {
              label: "Surahs",
            },
          ]}
        />
      </PageHeader>

      {/* ======================================================
          Main
      ======================================================= */}

      <section className="py-12 sm:py-16" aria-label="Surah list">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* ==================================================
              Toolbar
          =================================================== */}

          <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Search */}

              <div className="relative w-full lg:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />

                <Input
                  type="search"
                  value={query}
                  onChange={(event) => updateQuery(event.target.value)}
                  placeholder="Search Surah, meaning or number…"
                  aria-label="Search Surahs"
                  className="pl-10 pr-10"
                />

                {query && (
                  <button
                    type="button"
                    onClick={() => updateQuery("")}
                    className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-foreground"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Revelation filter */}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-xs font-medium text-muted">
                  <SlidersHorizontal size={15} aria-hidden="true" />

                  <span>Revelation</span>
                </div>

                <Tabs
                  tabs={["All", "Meccan", "Medinan"]}
                  active={revelation}
                  onChange={updateTab}
                />
              </div>

              {/* Count */}

              <p
                className="text-sm text-muted lg:min-w-[110px] lg:text-right"
                aria-live="polite"
              >
                {filtered.length} {filtered.length === 1 ? "Surah" : "Surahs"}
              </p>
            </div>

            {/* Active filters */}

            {hasFilters && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <span className="text-xs font-medium text-muted">
                  Active filters:
                </span>

                {query && (
                  <button
                    type="button"
                    onClick={() => updateQuery("")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-slate-100"
                  >
                    Search:{" "}
                    <span className="max-w-[180px] truncate">{query}</span>
                    <X size={12} />
                  </button>
                )}

                {revelation !== "All" && (
                  <button
                    type="button"
                    onClick={() => updateTab("All")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-slate-100"
                  >
                    {revelation}

                    <X size={12} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={clearFilters}
                  className="ml-1 text-xs font-semibold text-brand-600 hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* ==================================================
              API loading
          =================================================== */}

          {loading && (
            <div className="flex min-h-[360px] items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <Spinner className="h-8 w-8 text-brand-600" />

                <p className="text-sm text-muted">Loading Surahs…</p>
              </div>
            </div>
          )}

          {/* ==================================================
              API error
          =================================================== */}

          {error && !loading && (
            <div className="py-10">
              <ErrorState
                title="Could not load Surahs"
                description={
                  error?.message ||
                  "Please try again. If the problem persists, the Quran API may be temporarily unavailable."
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

          {/* ==================================================
              No API data
          =================================================== */}

          {!loading && !error && allSurahs.length === 0 && (
            <div className="py-10">
              <EmptyState
                icon={LayoutGrid}
                title="No Surahs available"
                description="The Quran API did not return any Surahs right now."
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

          {/* ==================================================
              Filtered empty
          =================================================== */}

          {!loading &&
            !error &&
            allSurahs.length > 0 &&
            visible.length === 0 && (
              <div className="py-10">
                <EmptyState
                  icon={Search}
                  title="No Surahs found"
                  description={
                    query
                      ? `No Surah matches "${query}". Try another spelling, Arabic name or Surah number.`
                      : "No Surahs match the selected revelation filter."
                  }
                  action={
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  }
                />
              </div>
            )}

          {/* ==================================================
              Surah grid
          =================================================== */}

          {!loading && !error && visible.length > 0 && (
            <>
              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((surah, index) => {
                  const id = getSurahId(surah);

                  return (
                    <Reveal
                      key={id ?? `surah-${startIndex + index}`}
                      delay={(index % PAGE_SIZE) * 25}
                    >
                      <SurahCard surah={surah} />
                    </Reveal>
                  );
                })}
              </div>

              {/* ==================================================
                    Result summary
                =================================================== */}

              <div className="mt-8 flex flex-col gap-2 text-center text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:text-left">
                <p>
                  Showing {startIndex + 1} to{" "}
                  {Math.min(startIndex + visible.length, filtered.length)} of{" "}
                  {filtered.length} Surahs
                </p>

                {allSurahs.length === 114 && <p>Complete Quran · 114 Surahs</p>}
              </div>
            </>
          )}

          {/* ==================================================
              Pagination
          =================================================== */}

          {!loading && !error && totalPages > 1 && (
            <Pagination
              page={safePage}
              totalPages={totalPages}
              onChange={(nextPage) => {
                setPage(nextPage);

                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                });
              }}
              className="mt-10"
            />
          )}
        </div>
      </section>
    </>
  );
}
