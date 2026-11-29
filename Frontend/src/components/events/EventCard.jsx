import { Link } from "react-router-dom";
import { MapPin, Clock, ArrowRight } from "lucide-react";
import { formatDate, formatTime } from "../../utils/helpers.js";
import { Badge } from "../common/ui.jsx";

const getImageUrl = (image) => {
  if (!image) return null;

  // Backend may return a complete URL.
  // For local development, make localhost media URLs explicit.
  if (image.startsWith("http://localhost:5000")) {
    return image;
  }

  return image;
};

export default function EventCard({ event, index = 0 }) {
  const dateValue = event.startDate || event.date;
  const date = dateValue ? new Date(dateValue) : null;

  const validDate = date && !Number.isNaN(date.getTime());

  const month = validDate
    ? date.toLocaleDateString("en-GB", {
        month: "short",
      })
    : "—";

  const day = validDate ? date.getDate() : "—";

  const time = event.startTime || (dateValue ? formatTime(dateValue) : "");

  const description = event.description || event.excerpt || "";

  const imageUrl = getImageUrl(event.image);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.25)]">
      {/* Event image */}
      {imageUrl && (
        <div className="relative h-36 w-full overflow-hidden bg-brand-50">
          <img
            src={imageUrl}
            alt={event.title || "Event"}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>
      )}

      <div className="flex items-stretch">
        {/* Date */}
        <div className="flex w-20 shrink-0 flex-col items-center justify-center bg-brand-900 py-5 text-ivory">
          <span className="font-display text-3xl font-semibold leading-none">
            {day}
          </span>

          <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            {month}
          </span>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 p-5">
          <div className="flex items-center justify-between gap-3">
            <Badge variant="gold">{event.category || "Event"}</Badge>

            {validDate && (
              <span className="text-xs text-muted">
                {formatDate(dateValue, "short")}
              </span>
            )}
          </div>

          <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-ink">
            {event.title}
          </h3>

          {description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line px-5 py-3.5">
        <ul className="min-w-0 space-y-1 text-xs text-muted">
          <li className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />

            <span>{time || "Time not available"}</span>
          </li>

          <li className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />

            <span className="truncate">
              {event.location ||
                event.address ||
                event.city ||
                "Location not available"}
            </span>
          </li>
        </ul>

        <Link
          to={`/events/${event.slug}`}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-700 transition-all duration-300 hover:gap-2.5 hover:text-brand-900"
          aria-label={`View details for ${event.title}`}
        >
          Details
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
