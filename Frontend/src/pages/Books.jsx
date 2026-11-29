import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";

import BookCard from "../components/books/BookCard";
import { publicBooks } from "../services/PublicBooksService";

const LANGUAGES = [
  { value: "", label: "All languages" },
  { value: "en", label: "English" },
  { value: "ur", label: "Urdu" },
  { value: "ar", label: "Arabic" },
  { value: "hi", label: "Hindi" },
];

const PAGE_SIZE = 12;

export default function Books() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;

    Promise.all([publicBooks.list(), publicBooks.categories().catch(() => [])])
      .then(([bookRows, categoryRows]) => {
        if (!active) return;
        setBooks(bookRows);
        setCategories(categoryRows);
      })
      .catch((err) => {
        if (active)
          setError(err?.response?.data?.message || "Unable to load books.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return books
      .filter((book) => {
        const categoryId = book.category?._id || book.category;

        return (
          (!category || categoryId === category) &&
          (!language || book.language === language) &&
          (!term ||
            [book.title, book.subtitle, book.author, book.publisher]
              .filter(Boolean)
              .join(" ")
              .toLowerCase()
              .includes(term))
        );
      })
      .sort(
        (a, b) =>
          Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) ||
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      );
  }, [books, search, category, language]);

  const reset = () => setVisible(PAGE_SIZE);

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#10281f]">
      {/* =====================================================
          PAGE HEADER (hardcoded — same look as the About page)
      ====================================================== */}
      <header className="relative overflow-hidden bg-brand-950 pattern-stars-light">
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">
            Books Library
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
            Read or download books from Sunni Dawate Islami, and listen to the
            audio editions wherever you are.
          </p>

          <div className="mt-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-6">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm">
                <li className="flex items-center gap-1.5">
                  <Link
                    to="/"
                    className="text-white/70 transition-colors hover:text-white"
                  >
                    Home
                  </Link>

                  <ChevronRight
                    className="h-3.5 w-3.5 text-white/30"
                    aria-hidden="true"
                  />
                </li>

                <li className="font-medium text-white" aria-current="page">
                  Books
                </li>
              </ol>
            </nav>

            {/* Search */}
            <div className="relative max-w-xl">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#55655d]"
              />

              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  reset();
                }}
                placeholder="Search by title, author or publisher"
                aria-label="Search books"
                className="w-full rounded-lg bg-white py-3.5 pl-11 pr-4 text-sm text-[#10281f] shadow-lg outline-none focus:ring-2 focus:ring-[#d4b25f]"
              />
            </div>
          </div>

          {/* Decorative circles */}
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/5"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10"
            aria-hidden="true"
          />
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        {/* Filters */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Categories"
          >
            {[{ _id: "", name: "All" }, ...categories].map((c) => (
              <button
                key={c._id || "all"}
                type="button"
                onClick={() => {
                  setCategory(c._id);
                  reset();
                }}
                aria-pressed={category === c._id}
                className={`rounded-full border px-4 py-1.5 text-sm transition ${
                  category === c._id
                    ? "border-[#0f3d2e] bg-[#0f3d2e] text-white"
                    : "border-[#cfd9d2] bg-white text-[#3d4f46] hover:border-[#1f6b4f]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              reset();
            }}
            aria-label="Filter by language"
            className="rounded-lg border border-[#cfd9d2] bg-white px-3 py-2 text-sm outline-none focus:border-[#1f6b4f]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        {/* States */}
        {loading && (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] rounded bg-[#dfe7e1]" />
                <div className="mt-4 h-4 w-3/4 rounded bg-[#dfe7e1]" />
                <div className="mt-2 h-3 w-1/2 rounded bg-[#e8eee9]" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}{" "}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="font-medium underline"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="py-20 text-center">
            <p className="font-serif text-2xl">No books match your search.</p>
            <p className="mt-2 text-sm text-[#55655d]">
              Try a different title or clear the filters.
            </p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            <p className="mb-6 text-sm text-[#55655d]">
              {filtered.length} {filtered.length === 1 ? "book" : "books"}
            </p>

            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {filtered.slice(0, visible).map((book) => (
                <BookCard key={book._id} book={book} categories={categories} />
              ))}
            </div>

            {visible < filtered.length && (
              <div className="mt-12 text-center">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  className="rounded-lg border border-[#0f3d2e] px-6 py-2.5 text-sm font-medium text-[#0f3d2e] transition hover:bg-[#0f3d2e] hover:text-white"
                >
                  Show more books
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
