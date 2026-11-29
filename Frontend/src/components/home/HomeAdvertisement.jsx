import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  X,
} from "lucide-react";

import { api, API_BASE_URL } from "../../services/api.js";

const HOMEPAGE_ENDPOINT = "/public/website/homepage";

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getHomepageData(response) {
  let current = response;

  /*
   * Backend:
   *
   * {
   *   success: true,
   *   data: {
   *     _id: "...",
   *     key: "homepage",
   *     data: {
   *       advertisements: []
   *     }
   *   }
   * }
   */

  // API envelope
  if (
    isObject(current) &&
    isObject(current.data) &&
    current.success !== undefined
  ) {
    current = current.data;
  }

  // CMS document
  if (
    isObject(current) &&
    isObject(current.data) &&
    current.key === "homepage"
  ) {
    current = current.data;
  }

  return isObject(current) ? current : {};
}

/*
 * Backend origin helper.
 */

function getBackendOrigin() {
  if (API_BASE_URL) {
    try {
      return new URL(API_BASE_URL, window.location.origin).origin;
    } catch {
      // fallback below
    }
  }

  return `${window.location.protocol}//${window.location.hostname}:5000`;
}

/*
 * Normalize backend asset URL.
 */

function normalizeAssetUrl(value) {
  if (!value || typeof value !== "string") {
    return "";
  }

  const raw = value.trim();

  if (!raw) {
    return "";
  }

  if (raw.startsWith("data:") || raw.startsWith("blob:")) {
    return raw;
  }

  const hasProtocol = /^https?:\/\//i.test(raw);

  try {
    /*
     * Relative paths use backend origin.
     *
     * Absolute URLs normally use their own origin.
     */
    const base = hasProtocol ? window.location.origin : getBackendOrigin();

    const parsed = new URL(raw, base);

    const hostname = parsed.hostname.toLowerCase();

    /*
     * Local development:
     *
     * Backend:
     * localhost:5000
     *
     * Frontend:
     * localhost:5173 / 5174 etc.
     *
     * When opened through LAN IP,
     * convert localhost to current hostname.
     */

    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0"
    ) {
      parsed.hostname = window.location.hostname || hostname;

      if (!parsed.port) {
        parsed.port = "5000";
      }
    }

    return parsed.toString();
  } catch {
    return raw;
  }
}

/*
 * Normalize advertisement object.
 */

function normalizeAdvertisement(item, index) {
  if (!isObject(item)) {
    return null;
  }

  return {
    ...item,

    title: typeof item.title === "string" ? item.title.trim() : "",

    subtitle: typeof item.subtitle === "string" ? item.subtitle.trim() : "",

    /*
     * Primary:
     * details
     *
     * Fallback:
     * description
     */
    details:
      typeof item.details === "string"
        ? item.details.trim()
        : typeof item.description === "string"
          ? item.description.trim()
          : "",

    image: normalizeAssetUrl(
      item.image || item.imageUrl || item.thumbnail || item.thumbnailUrl || "",
    ),

    buttonLabel:
      typeof item.buttonLabel === "string" ? item.buttonLabel.trim() : "",

    buttonUrl: typeof item.buttonUrl === "string" ? item.buttonUrl.trim() : "",

    enabled: item.enabled !== false,

    order: Number.isFinite(Number(item.order)) ? Number(item.order) : index + 1,
  };
}

/*
 * Only allow HTTP/HTTPS CTA URLs.
 */

function safeUrl(value) {
  if (!value || typeof value !== "string") {
    return "";
  }

  try {
    const url = new URL(value.trim(), window.location.origin);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }

    return url.toString();
  } catch {
    return "";
  }
}

// ------------------------------------------------------------
// Skeleton
// ------------------------------------------------------------

function AdvertisementSkeleton() {
  return (
    <section className="px-2 py-3 sm:px-6 md:px-0 lg:px-1">
      <div className="mx-auto w-full max-w-7xl">
        <div className="h-[150px] animate-pulse rounded-xl bg-slate-200 sm:h-[180px] md:h-[200px] lg:h-[215px]" />
      </div>
    </section>
  );
}

// ------------------------------------------------------------
// Main Component
// ------------------------------------------------------------

export default function HomeAdvertisement() {
  const [advertisements, setAdvertisements] = useState([]);

  const [loading, setLoading] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);

  const [imageFailed, setImageFailed] = useState({});

  /*
   * Advertisement details modal.
   */
  const [showDetails, setShowDetails] = useState(false);

  // ----------------------------------------------------------
  // Fetch advertisements
  // ----------------------------------------------------------

  useEffect(() => {
    let mounted = true;

    async function loadAdvertisements() {
      try {
        const response = await api.get(HOMEPAGE_ENDPOINT);

        if (!mounted) {
          return;
        }

        const homepage = getHomepageData(response);

        const rawAds = Array.isArray(homepage.advertisements)
          ? homepage.advertisements
          : [];

        const ads = rawAds
          .map(normalizeAdvertisement)
          .filter(Boolean)
          .filter((ad) => ad.enabled)
          .sort((a, b) => a.order - b.order);

        setAdvertisements(ads);
        setCurrentIndex(0);
        setImageFailed({});
      } catch (error) {
        console.error("[HomeAdvertisement] API error:", error);

        if (mounted) {
          setAdvertisements([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadAdvertisements();

    return () => {
      mounted = false;
    };
  }, []);

  // ----------------------------------------------------------
  // Auto rotate
  // ----------------------------------------------------------

  useEffect(() => {
    /*
     * Do not rotate advertisements while
     * details modal is open.
     */
    if (advertisements.length <= 1 || showDetails) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCurrentIndex((index) => (index + 1) % advertisements.length);
    }, 6000);

    return () => clearInterval(timer);
  }, [advertisements.length, showDetails]);

  // ----------------------------------------------------------
  // Current advertisement
  // ----------------------------------------------------------

  const currentAdvertisement = useMemo(() => {
    if (advertisements.length === 0) {
      return null;
    }

    return advertisements[currentIndex % advertisements.length] || null;
  }, [advertisements, currentIndex]);

  const hasMultiple = advertisements.length > 1;

  // ----------------------------------------------------------
  // Navigation
  // ----------------------------------------------------------

  const next = () => {
    if (!hasMultiple) {
      return;
    }

    setCurrentIndex((index) =>
      index + 1 >= advertisements.length ? 0 : index + 1,
    );
  };

  const previous = () => {
    if (!hasMultiple) {
      return;
    }

    setCurrentIndex((index) =>
      index - 1 < 0 ? advertisements.length - 1 : index - 1,
    );
  };

  // ----------------------------------------------------------
  // HARD BODY SCROLL LOCK
  // ----------------------------------------------------------

  useEffect(() => {
    if (!showDetails) {
      return undefined;
    }

    const body = document.body;
    const html = document.documentElement;

    /*
     * Remember exact page position.
     */
    const scrollY = window.scrollY;

    /*
     * Remember existing styles.
     */
    const previousBodyPosition = body.style.position;

    const previousBodyTop = body.style.top;

    const previousBodyWidth = body.style.width;

    const previousBodyOverflow = body.style.overflow;

    const previousBodyPaddingRight = body.style.paddingRight;

    const previousHtmlOverflow = html.style.overflow;

    /*
     * Prevent layout jump caused by
     * scrollbar disappearing.
     */
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    /*
     * Freeze body at current position.
     */
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";

    /*
     * Prevent horizontal/layout shift.
     */
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    /*
     * Lock html as well.
     */
    html.style.overflow = "hidden";

    /*
     * Restore everything when modal closes.
     */
    return () => {
      body.style.position = previousBodyPosition;

      body.style.top = previousBodyTop;

      body.style.width = previousBodyWidth;

      body.style.overflow = previousBodyOverflow;

      body.style.paddingRight = previousBodyPaddingRight;

      html.style.overflow = previousHtmlOverflow;

      /*
       * Restore exact scroll position.
       */
      window.scrollTo(0, scrollY);
    };
  }, [showDetails]);

  // ----------------------------------------------------------
  // Prevent touch/wheel leakage to background
  // ----------------------------------------------------------

  useEffect(() => {
    if (!showDetails) {
      return undefined;
    }

    const preventBackgroundTouch = (event) => {
      const modalContent = event.target.closest?.("[data-ad-modal-content]");

      /*
       * If touch happens outside
       * scrollable modal content,
       * prevent background movement.
       */
      if (!modalContent) {
        event.preventDefault();
      }
    };

    const preventBackgroundWheel = (event) => {
      const modalContent = event.target.closest?.("[data-ad-modal-content]");

      /*
       * Outside modal content:
       * block wheel completely.
       */
      if (!modalContent) {
        event.preventDefault();
      }
    };

    document.addEventListener("touchmove", preventBackgroundTouch, {
      passive: false,
    });

    document.addEventListener("wheel", preventBackgroundWheel, {
      passive: false,
    });

    return () => {
      document.removeEventListener("touchmove", preventBackgroundTouch);

      document.removeEventListener("wheel", preventBackgroundWheel);
    };
  }, [showDetails]);

  // ----------------------------------------------------------
  // Escape key
  // ----------------------------------------------------------

  useEffect(() => {
    if (!showDetails) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowDetails(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showDetails]);

  // ----------------------------------------------------------
  // Loading
  // ----------------------------------------------------------

  if (loading) {
    return <AdvertisementSkeleton />;
  }

  // ----------------------------------------------------------
  // No advertisement
  // ----------------------------------------------------------

  if (!currentAdvertisement) {
    return null;
  }

  // ----------------------------------------------------------
  // Current values
  // ----------------------------------------------------------

  const image = currentAdvertisement.image;

  const advertisementKey =
    currentAdvertisement._id || currentAdvertisement.id || currentIndex;

  const currentImageFailed = Boolean(imageFailed[advertisementKey]);

  const buttonUrl = safeUrl(currentAdvertisement.buttonUrl);

  const showButton = Boolean(currentAdvertisement.buttonLabel && buttonUrl);

  const showMore = Boolean(currentAdvertisement.details);

  // ----------------------------------------------------------
  // Render
  // ----------------------------------------------------------

  return (
    <>
      {/* ======================================================
          ADVERTISEMENT BANNER
      ====================================================== */}

      <section className="py-3 sm:px-6 md:px-0 lg:px-1">
        <div className="mx-auto w-full max-w-7xl">
          <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* ==================================================
                AD IMAGE / BANNER
            ================================================== */}

            <div className="relative h-[150px] w-full overflow-hidden sm:h-[180px] md:h-[200px] lg:h-[215px]">
              {image && !currentImageFailed ? (
                <img
                  key={image}
                  src={image}
                  alt={currentAdvertisement.title || "Advertisement"}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    console.error(
                      "[HomeAdvertisement] Image failed to load:",
                      image,
                    );

                    setImageFailed((prev) => ({
                      ...prev,
                      [advertisementKey]: true,
                    }));
                  }}
                />
              ) : (
                <div className="absolute inset-0 bg-emerald-900" />
              )}

              {/* ==================================================
                  DARK OVERLAY
              ================================================== */}

              <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />

              {/* ==================================================
                  CONTENT
              ================================================== */}

              <div className="absolute inset-0 flex items-center">
                <div className="w-full px-5 sm:px-7 md:px-9">
                  <div className="max-w-xl">
                    {/* Sponsored */}

                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-white backdrop-blur-sm sm:text-[10px]">
                      <Megaphone size={11} />
                      Sponsored
                    </div>

                    {/* Title */}

                    {currentAdvertisement.title && (
                      <h2 className="line-clamp-1 text-lg font-semibold leading-tight text-white sm:text-xl md:text-2xl">
                        {currentAdvertisement.title}
                      </h2>
                    )}

                    {/* Subtitle */}

                    {currentAdvertisement.subtitle && (
                      <p className="mt-1 line-clamp-2 max-w-lg text-xs leading-5 text-white/85 sm:text-sm">
                        {currentAdvertisement.subtitle}
                      </p>
                    )}

                    {/* ==================================================
                        BUTTONS
                    ================================================== */}

                    {(showButton || showMore) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {/* CTA */}

                        {showButton && (
                          <a
                            href={buttonUrl}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 transition hover:bg-slate-100 sm:px-4 sm:py-2.5 sm:text-sm"
                          >
                            {currentAdvertisement.buttonLabel}

                            <ArrowRight size={14} />
                          </a>
                        )}

                        {/* More */}

                        {showMore && (
                          <button
                            type="button"
                            onClick={() => setShowDetails(true)}
                            className="inline-flex items-center rounded-lg border border-white/60 bg-black/30 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black/50 sm:px-4 sm:py-2.5 sm:text-sm"
                          >
                            More
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ==================================================
                  SLIDER CONTROLS
              ================================================== */}

              {hasMultiple && (
                <>
                  {/* Previous */}

                  <button
                    type="button"
                    onClick={previous}
                    aria-label="Previous advertisement"
                    className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 sm:left-3 sm:h-9 sm:w-9"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {/* Next */}

                  <button
                    type="button"
                    onClick={next}
                    aria-label="Next advertisement"
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 sm:right-3 sm:h-9 sm:w-9"
                  >
                    <ChevronRight size={18} />
                  </button>

                  {/* Counter */}

                  <div className="absolute right-3 top-3 rounded-full bg-black/40 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
                    {currentIndex + 1}/{advertisements.length}
                  </div>
                </>
              )}

              {/* ==================================================
                  DOTS
              ================================================== */}

              {hasMultiple && (
                <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                  {advertisements.map((ad, index) => (
                    <button
                      key={ad._id || ad.id || `${ad.title}-${index}`}
                      type="button"
                      onClick={() => setCurrentIndex(index)}
                      aria-label={`Show advertisement ${index + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        index === currentIndex
                          ? "w-5 bg-white"
                          : "w-1.5 bg-white/50"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================================
          ADVERTISEMENT DETAILS MODAL
      =========================================================== */}

      {showDetails && (
        <div
          className="fixed inset-0 z-[100] flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-black/70 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="advertisement-details-title"
          onMouseDown={(event) => {
            /*
             * Only backdrop click closes.
             */
            if (event.target === event.currentTarget) {
              setShowDetails(false);
            }
          }}
          onTouchStart={(event) => {
            /*
             * Prevent touch from being
             * interpreted as background scroll.
             */
            if (event.target === event.currentTarget) {
              event.preventDefault();
            }
          }}
        >
          {/* ======================================================
              MODAL BOX
          ====================================================== */}

          <div
            className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onMouseDown={(event) => {
              event.stopPropagation();
            }}
            onTouchStart={(event) => {
              event.stopPropagation();
            }}
          >
            {/* ==================================================
                HEADER
            ================================================== */}

            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div className="min-w-0 pr-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sponsored
                </p>

                <h2
                  id="advertisement-details-title"
                  className="mt-0.5 truncate text-lg font-semibold text-slate-900"
                >
                  Advertisement Details
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowDetails(false)}
                aria-label="Close advertisement details"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={20} />
              </button>
            </div>

            {/* ==================================================
                SCROLLABLE CONTENT
            ================================================== */}

            <div
              data-ad-modal-content
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              style={{
                WebkitOverflowScrolling: "touch",
                touchAction: "pan-y",
              }}
              onTouchMove={(event) => {
                /*
                 * Keep touch scrolling inside
                 * this modal content.
                 */
                event.stopPropagation();
              }}
              onWheel={(event) => {
                /*
                 * Keep wheel scrolling inside
                 * this modal content.
                 */
                event.stopPropagation();
              }}
            >
              {/* Advertisement image */}

              {currentAdvertisement.image && (
                <img
                  src={currentAdvertisement.image}
                  alt={currentAdvertisement.title || "Advertisement"}
                  className="h-48 w-full object-cover sm:h-64"
                />
              )}

              {/* Advertisement information */}

              <div className="space-y-4 p-5 sm:p-6">
                {/* Title */}

                {currentAdvertisement.title && (
                  <h3 className="text-xl font-semibold leading-tight text-slate-900 sm:text-2xl">
                    {currentAdvertisement.title}
                  </h3>
                )}

                {/* Subtitle */}

                {currentAdvertisement.subtitle && (
                  <p className="text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                    {currentAdvertisement.subtitle}
                  </p>
                )}

                {/* Details */}

                {currentAdvertisement.details && (
                  <div className="whitespace-pre-line text-sm leading-7 text-slate-700 sm:text-base sm:leading-8">
                    {currentAdvertisement.details}
                  </div>
                )}
              </div>
            </div>

            {/* ==================================================
                FOOTER
            ================================================== */}

            <div className="shrink-0 border-t border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex gap-3">
                {/* Close */}

                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Close
                </button>

                {/* Contact / CTA */}

                {showButton && (
                  <a
                    href={buttonUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-emerald-800"
                  >
                    {currentAdvertisement.buttonLabel}

                    <ArrowRight size={15} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
