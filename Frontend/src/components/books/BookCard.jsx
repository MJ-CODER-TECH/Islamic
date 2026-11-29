import { Link } from "react-router-dom";
import { BookOpen, Headphones } from "lucide-react";

import { getCover, getCategoryName } from "../../services/PublicBooksService";

export default function BookCard({ book, categories }) {
  const cover = getCover(book);
  const category = getCategoryName(book, categories);

  return (
    <Link
      to={`/books/${book.slug || book._id}`}
      className="group block focus-visible:outline-none"
    >
      {/* Cover: the one memorable element, styled like a book standing up */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-r-md rounded-l-sm bg-[#e4ebe5] shadow-[0_14px_28px_-12px_rgba(15,61,46,0.45)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_22px_34px_-14px_rgba(15,61,46,0.55)] group-focus-visible:ring-2 group-focus-visible:ring-[#a8832f] group-focus-visible:ring-offset-2">
        {cover ? (
          <img
            src={cover}
            alt={`Cover of ${book.title}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#0f3d2e] p-5 text-center text-white">
            <BookOpen size={28} className="text-[#d4b25f]" />
            <span className="font-serif text-lg leading-snug">
              {book.title}
            </span>
          </div>
        )}

        {/* spine shadow */}
        <span className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 to-transparent" />

        {book.isFeatured && (
          <span className="absolute right-2 top-2 rounded bg-[#a8832f] px-2 py-0.5 text-[11px] font-semibold text-white">
            Featured
          </span>
        )}
      </div>

      <div className="mt-4 space-y-1">
        <h3 className="font-serif text-lg leading-snug text-[#10281f] group-hover:text-[#1f6b4f]">
          {book.title}
        </h3>

        <p className="text-sm text-[#55655d]">{book.author || "—"}</p>

        <p className="flex items-center gap-2 text-xs text-[#7b8a82]">
          {category && <span>{category}</span>}
          {category && Number(book.totalPages) > 0 && (
            <span aria-hidden>·</span>
          )}
          {Number(book.totalPages) > 0 && <span>{book.totalPages} pages</span>}
          {book.hasAudio && (
            <Headphones size={13} aria-label="Audio available" />
          )}
        </p>
      </div>
    </Link>
  );
}
