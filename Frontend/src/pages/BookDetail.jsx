import { Suspense, lazy, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Download, Lock } from "lucide-react";

import {
  publicBooks,
  assetUrl,
  getCover,
  getPdf,
  getCategoryName,
} from "../services/PublicBooksService";

// pdf.js is large, so it only loads when a book with a PDF is opened.
const BookReader = lazy(() => import("../components/books/BookReader"));

const LANGUAGE_NAMES = { en: "English", ur: "Urdu", ar: "Arabic", hi: "Hindi" };
const RTL_LANGUAGES = ["ur", "ar", "fa"];

export default function BookDetail() {
  const { slug } = useParams();

  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [audio, setAudio] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    publicBooks
      .get(slug)
      .then(async (data) => {
        if (!active) return;

        if (!data) {
          setError("This book could not be found.");
          return;
        }

        setBook(data);

        const [chapterRows, audioRows] = await Promise.all([
          Array.isArray(data.chapters)
            ? data.chapters
            : publicBooks.chapters(data._id),
          Array.isArray(data.audio) ? data.audio : publicBooks.audio(data._id),
        ]);

        if (!active) return;
        setChapters(chapterRows);
        setAudio(audioRows);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err?.response?.status === 404
            ? "This book could not be found."
            : err?.response?.data?.message || "Unable to load this book.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const scrollToReader = () => {
    document
      .getElementById("reader")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f8f5] px-4 py-16">
        <div className="mx-auto grid max-w-5xl animate-pulse gap-10 md:grid-cols-[280px_1fr]">
          <div className="aspect-[3/4] rounded bg-[#dfe7e1]" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 rounded bg-[#dfe7e1]" />
            <div className="h-4 w-1/3 rounded bg-[#e8eee9]" />
            <div className="h-24 rounded bg-[#e8eee9]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !book) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f6f8f5] px-4 text-center">
        <div>
          <p className="font-serif text-2xl text-[#10281f]">
            {error || "This book could not be found."}
          </p>
          <Link
            to="/books"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#1f6b4f] hover:underline"
          >
            <ArrowLeft size={16} /> Back to all books
          </Link>
        </div>
      </main>
    );
  }

  const cover = getCover(book);
  const pdf = getPdf(book);
  const category = getCategoryName(book);

  const facts = [
    ["Author", book.author],
    ["Publisher", book.publisher],
    ["Language", LANGUAGE_NAMES[book.language] || book.language],
    ["Year", book.publishedYear],
    ["Pages", Number(book.totalPages) || null],
    ["Chapters", chapters.length || Number(book.totalChapters) || null],
  ].filter(([, value]) => value);

  const wholeBookAudio = audio.filter((track) => !track.chapter);

  const audioForChapter = (chapterId) =>
    audio.filter(
      (track) => (track.chapter?._id || track.chapter) === chapterId,
    );

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#10281f]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
        <Link
          to="/books"
          className="inline-flex items-center gap-2 text-sm text-[#55655d] hover:text-[#1f6b4f]"
        >
          <ArrowLeft size={16} /> All books
        </Link>

        <div className="mt-8 grid gap-10 md:grid-cols-[280px_1fr]">
          {/* Cover */}
          <div>
            <div className="relative aspect-[3/4] overflow-hidden rounded-r-md rounded-l-sm bg-[#0f3d2e] shadow-[0_24px_40px_-16px_rgba(15,61,46,0.55)]">
              {cover ? (
                <img
                  src={cover}
                  alt={`Cover of ${book.title}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                  <BookOpen size={32} className="text-[#d4b25f]" />
                  <span className="font-serif text-xl">{book.title}</span>
                </div>
              )}

              <span className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/30 to-transparent" />
            </div>
          </div>

          {/* Info */}
          <div>
            {category && (
              <p className="text-sm font-medium text-[#a8832f]">{category}</p>
            )}

            <h1 className="mt-1 font-serif text-4xl leading-tight">
              {book.title}
            </h1>

            {book.subtitle && (
              <p className="mt-2 text-lg text-[#55655d]">{book.subtitle}</p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {pdf ? (
                <>
                  <button
                    type="button"
                    onClick={scrollToReader}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0f3d2e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1f6b4f]"
                  >
                    <BookOpen size={17} /> Read online
                  </button>

                  <a
                    href={pdf}
                    download
                    className="inline-flex items-center gap-2 rounded-lg border border-[#0f3d2e] px-5 py-3 text-sm font-semibold text-[#0f3d2e] transition hover:bg-[#0f3d2e] hover:text-white"
                  >
                    <Download size={17} /> Download PDF
                  </a>
                </>
              ) : (
                <p className="rounded-lg bg-[#e8eee9] px-4 py-3 text-sm text-[#55655d]">
                  The PDF for this book is not available yet.
                </p>
              )}
            </div>

            {book.description && (
              <p className="mt-8 max-w-prose whitespace-pre-line leading-7 text-[#34463d]">
                {book.description}
              </p>
            )}

            {facts.length > 0 && (
              <dl className="mt-8 grid max-w-prose grid-cols-2 gap-x-8 gap-y-4 border-t border-[#d9e2db] pt-6 text-sm sm:grid-cols-3">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[#7b8a82]">{label}</dt>
                    <dd className="mt-0.5 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {Array.isArray(book.tags) && book.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {book.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#e8eee9] px-3 py-1 text-xs text-[#3d4f46]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Notebook reader */}
        {pdf && (
          <section id="reader" className="mt-14 scroll-mt-6">
            <h2 className="font-serif text-2xl">Read this book here</h2>

            <p className="mb-5 mt-1 text-sm text-[#55655d]">
              Tap any word to hear it. Tap the empty part of a page, swipe, or
              use the arrow keys to turn pages.
            </p>

            <Suspense
              fallback={
                <div className="grid h-96 animate-pulse place-items-center rounded-2xl bg-[#0f3d2e] text-sm text-white/70">
                  Opening book…
                </div>
              }
            >
              <BookReader
                url={pdf}
                title={book.title}
                lang={book.language}
                rtl={RTL_LANGUAGES.includes(book.language)}
              />
            </Suspense>
          </section>
        )}

        {/* Audio for the whole book */}
        {wholeBookAudio.length > 0 && (
          <section className="mt-14">
            <h2 className="font-serif text-2xl">Listen to the audio edition</h2>

            <ul className="mt-5 space-y-4">
              {wholeBookAudio.map((track) => (
                <li
                  key={track._id}
                  className="rounded-lg border border-[#d9e2db] bg-white p-4"
                >
                  <p className="mb-2 text-sm font-medium">{track.title}</p>
                  <audio
                    controls
                    preload="none"
                    src={assetUrl(track.url)}
                    className="w-full"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Chapters */}
        {chapters.length > 0 && (
          <section className="mt-14">
            <h2 className="font-serif text-2xl">Chapters</h2>

            <ol className="mt-5 divide-y divide-[#d9e2db] rounded-lg border border-[#d9e2db] bg-white">
              {chapters.map((chapter) => {
                const tracks = audioForChapter(chapter._id);

                return (
                  <li key={chapter._id} className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium">
                          {chapter.chapterNumber
                            ? `${chapter.chapterNumber}. `
                            : ""}
                          {chapter.title}
                        </p>

                        {chapter.description && (
                          <p className="mt-1 text-sm text-[#55655d]">
                            {chapter.description}
                          </p>
                        )}

                        {chapter.pageStart > 0 && (
                          <p className="mt-1 text-xs text-[#7b8a82]">
                            Pages {chapter.pageStart}–{chapter.pageEnd}
                          </p>
                        )}
                      </div>

                      {chapter.isFree === false && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f1ead6] px-2.5 py-1 text-xs text-[#7a5f1b]">
                          <Lock size={12} /> Locked
                        </span>
                      )}
                    </div>

                    {tracks.map((track) => (
                      <audio
                        key={track._id}
                        controls
                        preload="none"
                        src={assetUrl(track.url)}
                        className="mt-3 w-full"
                        aria-label={track.title}
                      />
                    ))}
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
