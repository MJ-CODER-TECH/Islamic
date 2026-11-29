import { Play, Image as ImageIcon, Video } from "lucide-react";
import { formatDate, formatDuration } from "../../utils/helpers.js";
import { Badge } from "../common/ui.jsx";

const getId = (item) => item?.id || item?._id || null;

const getType = (item) => {
  const type = String(item?.type || "").toLowerCase();

  if (type === "image") return "photo";
  return type;
};

const getUrl = (item) =>
  item?.url ||
  item?.fileUrl ||
  item?.mediaUrl ||
  item?.imageUrl ||
  item?.videoUrl ||
  null;

const getDate = (item) =>
  item?.date || item?.publishedAt || item?.createdAt || null;

export default function MediaCard({ item, index = 0, onOpen }) {
  const type = getType(item);

  const isVideo = type === "video";
  const isPhoto = type === "photo";

  const url = getUrl(item);
  const id = getId(item);

  const title = item?.title || "Media";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.25)]">
      {/* =====================================================
          MEDIA PREVIEW
      ====================================================== */}

      <button
        type="button"
        onClick={() => onOpen?.(item)}
        className="relative block w-full text-left"
        aria-label={`${isVideo ? "Play video" : "View photo"}: ${title}`}
      >
        <div className="relative h-44 w-full overflow-hidden bg-brand-950">
          {/* =================================================
              ACTUAL PHOTO
          ================================================== */}

          {isPhoto && url && (
            <img
              src={url}
              alt={title}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          )}

          {/* =================================================
              ACTUAL VIDEO THUMBNAIL
          ================================================== */}

          {isVideo && url && (
            <video
              src={url}
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              onLoadedMetadata={(event) => {
                try {
                  event.currentTarget.currentTime = 0.1;
                } catch {
                  // Ignore browsers that do not allow seeking.
                }
              }}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          )}

          {/* =================================================
              FALLBACK BACKGROUND
          ================================================== */}

          {!url && (
            <div className="absolute inset-0 overflow-hidden bg-brand-700">
              <svg
                className="absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id={`media-pattern-${id || index}`}
                    width="72"
                    height="72"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M36 8l8 20 20 8-20 8-8 20-8-20-20-8 20-8z"
                      fill="none"
                      stroke="rgba(247,244,236,0.12)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>

                <rect
                  width="100%"
                  height="100%"
                  fill={`url(#media-pattern-${id || index})`}
                />
              </svg>
            </div>
          )}

          {/* =================================================
              DARK OVERLAY
          ================================================== */}

          {(url || isVideo || isPhoto) && (
            <div className="absolute inset-0 bg-gradient-to-t from-brand-950/70 via-transparent to-brand-950/10 opacity-60 transition-opacity duration-300 group-hover:opacity-80" />
          )}

          {/* =================================================
              PLAY / VIEW BUTTON
          ================================================== */}

          <div className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-gold-400 group-hover:text-brand-950">
              {isVideo ? (
                <Play className="ml-0.5 h-6 w-6" aria-hidden="true" />
              ) : (
                <ImageIcon className="h-6 w-6" aria-hidden="true" />
              )}
            </span>
          </div>

          {/* =================================================
              TYPE BADGE
          ================================================== */}

          <span className="absolute left-3 top-3">
            <Badge variant="dark">
              {isVideo ? (
                <>
                  <Video className="mr-1 inline h-3 w-3" aria-hidden="true" />
                  Video
                </>
              ) : (
                <>
                  <ImageIcon
                    className="mr-1 inline h-3 w-3"
                    aria-hidden="true"
                  />
                  Photo
                </>
              )}
            </Badge>
          </span>

          {/* =================================================
              VIDEO DURATION
          ================================================== */}

          {isVideo &&
            item?.duration !== undefined &&
            item?.duration !== null && (
              <span className="absolute bottom-3 right-3 rounded-full bg-brand-950/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                {formatDuration(item.duration)}
              </span>
            )}
        </div>
      </button>

      {/* =====================================================
          CONTENT
      ====================================================== */}

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-semibold leading-snug text-ink">
          {title}
        </h3>

        {item?.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {item.description}
          </p>
        )}

        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>{item?.category || "General"}</span>

          {getDate(item) && (
            <>
              <span aria-hidden="true">·</span>

              <span>{formatDate(getDate(item), "short")}</span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
