import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import {
  BookOpen,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ExternalLink,
  FileText,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";

import { featuredSurahIds } from "../data/quran.js";

import { getQuranPdf, getSurahs } from "../services/quranService.js";

import { useAsync } from "../hooks/useAsync.js";

import {
  PageHeader,
  Breadcrumb,
  SectionHeading,
  Reveal,
  Button,
  Badge,
  Modal,
} from "../components/common/ui.jsx";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/* ============================================================
   Helpers
   ============================================================ */

const getSurahId = (surah) => {
  const value = Number(surah?.number ?? surah?.id ?? surah?.surahNumber);

  return Number.isInteger(value) ? value : null;
};

const getArabicName = (surah) => {
  return String(surah?.arabicName ?? surah?.arabic ?? "").trim();
};

const getDisplayName = (surah) => {
  return String(
    surah?.transliteration ?? surah?.name ?? surah?.englishName ?? "",
  ).trim();
};

const getEnglishName = (surah) => {
  return String(surah?.englishName ?? surah?.meaning ?? "").trim();
};

const getPdfUrl = (pdf) => {
  if (!pdf) return null;

  const candidate =
    pdf.fileUrl ||
    pdf.url ||
    pdf.fileURL ||
    pdf.path ||
    pdf.filePath ||
    pdf.link ||
    null;

  if (!candidate || typeof candidate !== "string") {
    return null;
  }

  const trimmed = candidate.trim();

  return trimmed.length > 0 ? trimmed : null;
};

/* ============================================================
   Quran Reader Modal
   ============================================================ */

function QuranReaderModal({ open, onClose }) {
  const [page, setPage] = useState(1);

  const [pdf, setPdf] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);

  const [loading, setLoading] = useState(false);

  const [rendering, setRendering] = useState(false);

  const [error, setError] = useState("");

  const canvasRef = useRef(null);

  const totalPages = pdfDoc?.numPages || 0;

  /* ----------------------------------------------------------
     Load active Quran PDF
  ---------------------------------------------------------- */

  const loadPdf = async () => {
    setLoading(true);
    setError("");

    setPdfDoc(null);

    try {
      const response = await getQuranPdf();

      if (!response) {
        throw new Error("Active Quran PDF was not found.");
      }

      const url = getPdfUrl(response);

      if (!url) {
        throw new Error(
          "Quran PDF response did not contain a recognizable file URL.",
        );
      }

      const resolvedUrl = /^https?:\/\//i.test(url)
        ? url
        : new URL(url, window.location.origin).toString();

      const doc = await pdfjsLib.getDocument({
        url: resolvedUrl,
        wasmUrl: "/pdfjs-wasm/",
      }).promise;

      setPdf(response);
      setPdfDoc(doc);
    } catch (err) {
      console.error("Quran PDF loading error:", err);

      setPdf(null);
      setPdfDoc(null);

      setError(err?.message || "Unable to load the Quran PDF.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    setPage(1);

    loadPdf();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* ----------------------------------------------------------
     Render current PDF page
  ---------------------------------------------------------- */

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) {
      return;
    }

    let cancelled = false;

    const renderPage = async () => {
      setRendering(true);

      try {
        const pageObj = await pdfDoc.getPage(page);

        const viewport = pageObj.getViewport({
          scale: 1.5,
        });

        const canvas = canvasRef.current;

        if (!canvas) return;

        const context = canvas.getContext("2d");

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await pageObj.render({
          canvasContext: context,
          viewport,
        }).promise;
      } catch (err) {
        if (!cancelled) {
          console.error("Quran page render error:", err);

          setError("Unable to render this page.");
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, page]);

  /* ----------------------------------------------------------
     PDF URL
  ---------------------------------------------------------- */

  const pdfUrl = useMemo(() => {
    return getPdfUrl(pdf) || "";
  }, [pdf]);

  /* ----------------------------------------------------------
     Navigation
  ---------------------------------------------------------- */

  const previousPage = () => {
    setPage((currentPage) => Math.max(1, currentPage - 1));
  };

  const nextPage = () => {
    setPage((currentPage) =>
      Math.min(totalPages || currentPage, currentPage + 1),
    );
  };

  const handlePageChange = (event) => {
    const value = Number(event.target.value);

    setPage(Math.min(totalPages || value, Math.max(1, value)));
  };

  /* ----------------------------------------------------------
     Open PDF
  ---------------------------------------------------------- */

  const openPdfInNewTab = () => {
    if (!pdfUrl) return;

    window.open(pdfUrl, "_blank", "noopener,noreferrer");
  };

  /* ----------------------------------------------------------
     Render
  ---------------------------------------------------------- */

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quran Reader — Mushaf"
      size="lg"
    >
      <div className="flex flex-col">
        {/* =====================================================
            Reader Header
        ====================================================== */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
              Mushaf Reader
            </p>

            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              Holy Quran
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {pdf && (
              <Badge variant="default">
                <FileText className="h-3 w-3" aria-hidden="true" />
                PDF
              </Badge>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={openPdfInNewTab}
              disabled={!pdfUrl}
            >
              Open full PDF
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* =====================================================
            Page Information
        ====================================================== */}

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-muted">{pdf?.title || "Quran Majeed"}</p>

          <p className="text-xs text-muted">
            Page <span className="font-semibold text-ink">{page}</span> of{" "}
            <span className="font-semibold text-ink">{totalPages || "…"}</span>
          </p>
        </div>

        {/* =====================================================
            PDF PAGE
        ====================================================== */}

        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-slate-100">
          {loading && (
            <div className="flex aspect-[3/4] w-full items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-center">
                <Loader2
                  className="h-8 w-8 animate-spin text-brand-700"
                  aria-hidden="true"
                />

                <div>
                  <p className="text-sm font-semibold text-ink">
                    Loading Quran Majeed…
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    Loading the active PDF from the backend.
                  </p>
                </div>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="flex aspect-[3/4] w-full items-center justify-center p-8">
              <div className="max-w-sm text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                </span>

                <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                  Quran PDF unavailable
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {error}
                </p>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-5"
                  onClick={loadPdf}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Try again
                </Button>
              </div>
            </div>
          )}

          {!loading && !error && pdfDoc && (
            <div className="relative flex justify-center bg-white p-2">
              {rendering && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60">
                  <Loader2
                    className="h-6 w-6 animate-spin text-brand-700"
                    aria-hidden="true"
                  />
                </div>
              )}

              <canvas
                ref={canvasRef}
                className="max-h-[70vh] w-auto rounded-lg shadow-sm"
              />
            </div>
          )}
        </div>

        {/* =====================================================
            PDF DETAILS
        ====================================================== */}

        {pdf && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-parchment px-4 py-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-600">
                Quran PDF
              </p>

              <p className="mt-1 text-sm font-semibold text-ink">
                {pdf.title || "Quran Majeed"}
              </p>

              <p className="mt-0.5 text-xs text-muted">
                Version {pdf.version || "1.0.0"}
                {pdf.fileSize
                  ? ` · ${(pdf.fileSize / 1024 / 1024).toFixed(1)} MB`
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={openPdfInNewTab}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900"
            >
              View in new tab
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* =====================================================
            Reader Controls
        ====================================================== */}

        <div className="mt-5 rounded-2xl border border-line bg-white p-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={previousPage}
              disabled={page === 1 || loading || !pdfDoc}
              aria-label="Previous Quran page"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>

            <input
              type="range"
              min={1}
              max={totalPages || 1}
              value={page}
              onChange={handlePageChange}
              disabled={loading || !pdfDoc}
              aria-label="Go to Quran page"
              className="mx-1 flex-1 accent-brand-700"
            />

            <Button
              variant="outline"
              size="sm"
              onClick={nextPage}
              disabled={page === totalPages || loading || !pdfDoc}
              aria-label="Next Quran page"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="mt-3 flex items-center justify-center">
            <p className="text-xs text-muted">
              Use the controls to move through the{" "}
              <span className="font-semibold text-ink">
                {totalPages ? `${totalPages}-page` : ""}
              </span>{" "}
              Mushaf.
            </p>
          </div>
        </div>

        {/* =====================================================
            Footer
        ====================================================== */}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-xs leading-relaxed text-muted">
            Quran Majeed is loaded from the active PDF configured in the
            backend.
          </p>

          <span className="shrink-0 text-xs font-semibold text-muted">
            Learning Quran
          </span>
        </div>
      </div>
    </Modal>
  );
}

/* ============================================================
   Quran Page
   ============================================================ */

export default function Quran() {
  useSEO({
    title: "Quran",
    description:
      "Read the Holy Quran or browse all 114 surahs with Arabic names, transliteration, meanings and verse counts.",
  });

  const [readerOpen, setReaderOpen] = useState(false);

  /* ----------------------------------------------------------
     REAL SURAH DATA FROM BACKEND
  ---------------------------------------------------------- */

  const {
    data: surahsData,
    loading: surahsLoading,
    error: surahsError,
  } = useAsync(() => getSurahs(), []);

  /* ----------------------------------------------------------
     Normalize backend response
  ---------------------------------------------------------- */

  const surahs = useMemo(() => {
    if (!Array.isArray(surahsData)) {
      return [];
    }

    return [...surahsData]
      .filter((surah) => getSurahId(surah) !== null)
      .sort((a, b) => getSurahId(a) - getSurahId(b));
  }, [surahsData]);

  /* ----------------------------------------------------------
     Frequently read surahs
     
     featuredSurahIds is ONLY the configuration
     for which Surah numbers should appear.

     Actual Surah data comes from backend.
  ---------------------------------------------------------- */

  const featured = useMemo(() => {
    const configuredIds = Array.isArray(featuredSurahIds)
      ? featuredSurahIds
      : [];

    const byNumber = new Map(surahs.map((surah) => [getSurahId(surah), surah]));

    return configuredIds.map((id) => byNumber.get(Number(id))).filter(Boolean);
  }, [surahs]);

  return (
    <>
      {/* ======================================================
          PAGE HEADER
      ======================================================= */}

      <PageHeader
        title="The Holy Quran"
        description="Two ways to engage with the Book of Allah — read the actual Mushaf PDF or explore the structured guide to all 114 surahs."
      >
        <Breadcrumb
          items={[
            {
              label: "Home",
              to: "/",
            },
            {
              label: "Quran",
            },
          ]}
        />
      </PageHeader>

      {/* ======================================================
          QURAN ENTRY OPTIONS
      ======================================================= */}

      <section className="py-16 sm:py-20" aria-labelledby="quran-entry">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          {/* ==================================================
              READ QURAN
          =================================================== */}

          <Reveal>
            <button
              type="button"
              onClick={() => setReaderOpen(true)}
              className="group flex h-full w-full flex-col rounded-3xl bg-brand-950 p-8 text-left pattern-stars-light transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-24px_rgba(13,42,36,0.5)]"
              aria-label="Open the Quran reader"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-400 text-brand-950">
                <BookOpen className="h-7 w-7" aria-hidden="true" />
              </span>

              <span className="mt-6 flex items-center gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                  Mushaf Reader
                </span>

                <Badge variant="light">
                  <FileText className="h-3 w-3" aria-hidden="true" />
                  PDF
                </Badge>
              </span>

              <span className="mt-3 font-display text-3xl font-semibold text-white">
                Read Quran
              </span>

              <span className="mt-3 text-sm leading-relaxed text-white/60">
                Open the actual Quran Majeed PDF configured in the backend.
                Navigate through the Mushaf page by page.
              </span>

              <span className="mt-auto inline-flex items-center gap-2 pt-7 text-sm font-semibold text-gold-300 transition-all duration-300 group-hover:gap-3">
                Open Quran Reader
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </Reveal>

          {/* ==================================================
              BROWSE SURAHS
          =================================================== */}

          <Reveal delay={120}>
            <Link
              to="/quran/surahs"
              className="group flex h-full flex-col rounded-3xl border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_24px_60px_-24px_rgba(13,42,36,0.35)]"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:bg-brand-700 group-hover:text-white">
                <LayoutGrid className="h-7 w-7" aria-hidden="true" />
              </span>

              <span className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
                Structured Guide
              </span>

              <span className="mt-3 font-display text-3xl font-semibold text-ink">
                Browse Surahs
              </span>

              <span className="mt-3 text-sm leading-relaxed text-muted">
                Explore all 114 surahs with Arabic names, transliteration,
                meanings, verse counts and Meccan or Medinan classification —
                with full-text search.
              </span>

              <span className="mt-auto inline-flex items-center gap-2 pt-7 text-sm font-semibold text-brand-700 transition-all duration-300 group-hover:gap-3">
                Browse all 114 surahs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        </div>

        {/* ====================================================
            SYSTEM NOTE
        ===================================================== */}

        <p className="mx-auto mt-8 max-w-5xl px-4 text-center text-xs leading-relaxed text-muted sm:px-6 lg:px-8">
          The Mushaf reader uses the active Quran PDF returned by the backend,
          while the Surah index and frequently read Surahs use live structured
          Quran data.
        </p>
      </section>

      {/* ======================================================
          FEATURED SURAHS — REAL BACKEND DATA
      ======================================================= */}

      <section
        className="bg-white py-16 sm:py-20"
        aria-labelledby="featured-surahs"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="From the Quran"
              title="Frequently read surahs"
              description="Begin with these often-recited surahs, or browse the complete index."
            />
          </Reveal>

          {/* ==================================================
              LOADING
          =================================================== */}

          {surahsLoading && (
            <div className="mt-10 flex min-h-[180px] items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-7 w-7 animate-spin text-brand-700" />

                <p className="text-sm text-muted">Loading Surahs…</p>
              </div>
            </div>
          )}

          {/* ==================================================
              ERROR
          =================================================== */}

          {!surahsLoading && surahsError && (
            <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-red-600" />

              <p className="mt-3 text-sm font-semibold text-red-800">
                Unable to load Surahs
              </p>

              <p className="mt-1 text-xs text-red-700">
                {surahsError?.message ||
                  "The Quran Surah data could not be loaded."}
              </p>
            </div>
          )}

          {/* ==================================================
              REAL DATA
          =================================================== */}

          {!surahsLoading && !surahsError && featured.length > 0 && (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((surah, index) => {
                const number = getSurahId(surah);

                const displayName = getDisplayName(surah);

                const englishName = getEnglishName(surah);

                const arabicName = getArabicName(surah);

                return (
                  <Reveal key={number} delay={index * 70}>
                    <Link
                      to={`/quran/${number}`}
                      className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-parchment p-5 transition-all duration-300 hover:border-gold-300 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.3)]"
                    >
                      <span className="min-w-0">
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                          {number} · {englishName}
                        </span>

                        <span className="mt-1 block truncate font-display text-xl font-semibold text-ink">
                          {displayName}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-3">
                        {arabicName && (
                          <span
                            className="font-arabic text-2xl text-brand-800"
                            dir="rtl"
                            lang="ar"
                          >
                            {arabicName}
                          </span>
                        )}

                        <ArrowRight
                          className="h-4 w-4 text-line transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-brand-700"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          )}

          {/* ==================================================
              NO CONFIGURED FEATURED DATA
          =================================================== */}

          {!surahsLoading && !surahsError && featured.length === 0 && (
            <div className="mt-10 rounded-2xl border border-line bg-parchment p-8 text-center">
              <BookOpen className="mx-auto h-7 w-7 text-brand-700" />

              <p className="mt-3 text-sm font-semibold text-ink">
                No featured Surahs available
              </p>

              <p className="mt-1 text-xs text-muted">
                Add the desired Surah numbers to the featured configuration and
                make sure those Surahs exist in the backend.
              </p>
            </div>
          )}

          {/* ==================================================
              COMPLETE INDEX
          =================================================== */}

          <Reveal delay={120}>
            <div className="mt-10 text-center">
              <Button to="/quran/surahs" variant="outline">
                View complete index
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          READER MODAL
      ======================================================= */}

      <QuranReaderModal
        open={readerOpen}
        onClose={() => setReaderOpen(false)}
      />
    </>
  );
}
