import { Link } from "react-router-dom";
import { ArrowUpRight, User, Clock } from "lucide-react";
import { formatDate } from "../../utils/helpers.js";
import { Badge } from "../common/ui.jsx";

const getImageUrl = (image) => {
  if (!image) return null;

  return image;
};

export default function NewsCard({ article, index = 0 }) {
const imageUrl = getImageUrl(article.featuredImage);
  const dateValue = article.publishedAt || article.date || article.createdAt;

  const description = article.description || article.excerpt || "";

  const author = article.author || article.authorName || "Sunni Dawate Islami";

  const readTime = article.readTime || "";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.25)]">
      {/* News image */}
      <Link
        to={`/updates/${article.slug}`}
        aria-label={article.title}
        className="block"
      >
        {imageUrl ? (
          <div className="relative h-32 w-full overflow-hidden bg-brand-50 sm:h-36">
            <img
              src={imageUrl}
              alt={article.title || "News"}
              className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        ) : (
          <div className="flex h-32 w-full items-center justify-center bg-brand-50 text-sm text-muted sm:h-36">
            No image available
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          <Badge variant="gold">{article.category || "News"}</Badge>

          {dateValue && (
            <span className="text-xs text-muted">
              {formatDate(dateValue, "short")}
            </span>
          )}
        </div>

        <h3 className="mt-3 font-display text-xl font-semibold leading-snug">
          <Link
            to={`/updates/${article.slug}`}
            className="text-ink transition-colors hover:text-brand-800"
          >
            {article.title}
          </Link>
        </h3>

        {description && (
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              {author}
            </span>

            {readTime && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {readTime}
              </span>
            )}
          </div>

          <Link
            to={`/updates/${article.slug}`}
            aria-label={`Read more: ${article.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-all duration-300 hover:bg-brand-700 hover:text-white"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
