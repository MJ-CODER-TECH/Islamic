import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Search,
  Image as ImageIcon,
  ArrowRight,
  Headphones,
  Play,
  Video,
  Music2,
  FileImage,
  ExternalLink,
} from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";

import { getMedia, getMediaItem } from "../services/mediaService.js";

import { useAsync } from "../hooks/useAsync.js";

import { formatDate, formatDuration } from "../utils/helpers.js";

import {
  PageHeader,
  Breadcrumb,
  Tabs,
  Modal,
  Spinner,
  EmptyState,
  Button,
  Input,
  Badge,
  Reveal,
} from "../components/common/ui.jsx";

import MediaCard from "../components/media/MediaCard.jsx";

/* ============================================================
   Tabs
   ============================================================ */

const tabs = [
  {
    id: "photos",
    label: "Photos",
  },
  {
    id: "videos",
    label: "Videos",
  },
  {
    id: "audio",
    label: "Audio",
  },
];

/* ============================================================
   Tab metadata
   ============================================================ */

const tabMeta = {
  photos: {
    title: "Photos",
    description: "Moments from prayers, programs and community life.",
  },

  videos: {
    title: "Videos",
    description: "Lectures, recitations and event recordings.",
  },

  audio: {
    title: "Audio",
    description: "Listen to lectures and reminders in the audio library.",
  },
};

/* ============================================================
   Helpers
   ============================================================ */

const getId = (item) => {
  return item?.id || item?._id || null;
};

const getMediaType = (item) => {
  const type = String(item?.type || "").toLowerCase();

  /*
   * Backend uses:
   * image | video | audio
   *
   * Frontend UI uses:
   * photo | video | audio
   */

  if (type === "image") {
    return "photo";
  }

  if (type === "photo") {
    return "photo";
  }

  if (type === "video") {
    return "video";
  }

  if (type === "audio") {
    return "audio";
  }

  return type;
};

const getMediaUrl = (item) => {
  return (
    item?.url ||
    item?.fileUrl ||
    item?.mediaUrl ||
    item?.audioUrl ||
    item?.videoUrl ||
    item?.imageUrl ||
    null
  );
};

const getMediaDate = (item) => {
  return item?.publishedAt || item?.createdAt || item?.date || null;
};

const getCategory = (item) => {
  return item?.category || "General";
};

/* ============================================================
   Media Viewer
   ============================================================ */

function MediaViewer({ item, onClose }) {
  if (!item) {
    return null;
  }

  const type = getMediaType(item);
  const url = getMediaUrl(item);

  const title = item.title || "Media";

  return (
    <Modal open={Boolean(item)} onClose={onClose} title={title} size="lg">
      <div className="space-y-5">
        {/* ====================================================
            PHOTO
        ===================================================== */}

        {type === "photo" && url && (
          <div className="overflow-hidden rounded-2xl border border-line bg-slate-100">
            <img
              src={url}
              alt={title}
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
        )}

        {/* ====================================================
            VIDEO
        ===================================================== */}

        {type === "video" && url && (
          <div className="overflow-hidden rounded-2xl border border-line bg-black">
            <video
              src={url}
              controls
              playsInline
              preload="metadata"
              className="max-h-[70vh] w-full"
            >
              Your browser does not support video playback.
            </video>
          </div>
        )}

        {/* ====================================================
            AUDIO
        ===================================================== */}

        {type === "audio" && url && (
          <div className="rounded-2xl border border-line bg-parchment p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <Headphones className="h-7 w-7" aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
                  Audio
                </p>

                <h3 className="mt-1 truncate font-display text-xl font-semibold text-ink">
                  {title}
                </h3>
              </div>
            </div>

            <audio
              src={url}
              controls
              preload="metadata"
              className="mt-6 w-full"
            >
              Your browser does not support audio playback.
            </audio>
          </div>
        )}

        {/* ====================================================
            Missing URL
        ===================================================== */}

        {!url && (
          <div className="rounded-2xl border border-line bg-parchment p-8 text-center">
            <AlertCircleIcon />

            <p className="mt-3 text-sm font-medium text-ink">
              Media file unavailable
            </p>

            <p className="mt-1 text-xs text-muted">
              This media item does not currently have a playable file URL.
            </p>
          </div>
        )}

        {/* ====================================================
            Meta
        ===================================================== */}

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="gold">{getCategory(item)}</Badge>

          <Badge variant="outline">{type}</Badge>

          {getMediaDate(item) && (
            <p className="text-sm text-muted">
              {formatDate(getMediaDate(item))}
            </p>
          )}

          {type === "video" &&
            item.duration !== undefined &&
            item.duration !== null && (
              <Badge variant="outline">{formatDuration(item.duration)}</Badge>
            )}
        </div>

        {/* ====================================================
            Description
        ===================================================== */}

        {item.description && (
          <p className="text-sm leading-relaxed text-muted">
            {item.description}
          </p>
        )}

        {/* ====================================================
            Open source
        ===================================================== */}

        {url && (
          <div className="flex justify-end border-t border-line pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
            >
              Open media
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ============================================================
   Small fallback icon
   ============================================================ */

function AlertCircleIcon() {
  return (
    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
      <FileImage className="h-6 w-6" aria-hidden="true" />
    </span>
  );
}

/* ============================================================
   Audio Card
   ============================================================ */

function AudioCard({ item, index, onOpen }) {
  const id = getId(item);

  return (
    <Reveal key={id || index} delay={(index % 6) * 70}>
      <article className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.3)]">
        <div className="flex items-center justify-between gap-3">
          <Badge variant="gold">{getCategory(item)}</Badge>

          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
            <Headphones className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-ink">
          {item.title || "Audio"}
        </h3>

        {item.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {item.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          {getMediaDate(item) && <span>{formatDate(getMediaDate(item))}</span>}

          {item.duration !== undefined && item.duration !== null && (
            <span>{formatDuration(item.duration)}</span>
          )}
        </div>

        <div className="mt-auto pt-5">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => onOpen(item)}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Listen
          </Button>
        </div>
      </article>
    </Reveal>
  );
}

/* ============================================================
   Main Media Page
   ============================================================ */

export default function Media() {
  const { tab } = useParams();

  const navigate = useNavigate();

  const activeTab =
    tab && ["photos", "videos", "audio"].includes(tab) ? tab : "photos";

  const [query, setQuery] = useState("");

  const [category, setCategory] = useState("All");

  const [selected, setSelected] = useState(null);

  const [selectedLoading, setSelectedLoading] = useState(false);

  /* ==========================================================
     SEO
  =========================================================== */

  useSEO({
    title: `Media — ${tabMeta[activeTab].title}`,

    description: tabMeta[activeTab].description,
  });

  /* ==========================================================
     Backend type
  =========================================================== */

  const mediaType =
    activeTab === "photos"
      ? "photo"
      : activeTab === "videos"
        ? "video"
        : "audio";

  /* ==========================================================
     Load media
  =========================================================== */

  const {
    data: items,
    loading,
    error,
    refetch,
  } = useAsync(
    () =>
      getMedia({
        type: mediaType,
        category,
        search: query,
      }),
    [mediaType, category, query],
  );

  /* ==========================================================
     Normalize API result
  =========================================================== */

  const normalizedItems = useMemo(() => {
    if (!Array.isArray(items)) {
      return [];
    }

    return items.map((item) => ({
      ...item,

      id: getId(item),

      type: getMediaType(item),

      url: getMediaUrl(item),

      category: getCategory(item),

      date: getMediaDate(item),
    }));
  }, [items]);

  /* ==========================================================
     Categories
  =========================================================== */

  const categoriesForTab = useMemo(() => {
    const set = new Set(["All"]);

    normalizedItems.forEach((item) => {
      if (item.category) {
        set.add(item.category);
      }
    });

    return Array.from(set);
  }, [normalizedItems]);

  /* ==========================================================
     Tab change
  =========================================================== */

  const changeTab = (id) => {
    setCategory("All");

    setQuery("");

    navigate(`/media/${id}`);
  };

  /* ==========================================================
     Open media
  =========================================================== */

  const openMedia = async (item) => {
    setSelected(item);

    const id = getId(item);

    /*
     * We already have enough data for
     * photo/video/audio playback.
     *
     * Try fetching the complete record
     * when an ID exists so description,
     * metadata or updated URL is available.
     */

    if (!id) {
      return;
    }

    try {
      setSelectedLoading(true);

      const fullItem = await getMediaItem(id);

      if (fullItem) {
        setSelected({
          ...fullItem,

          id: getId(fullItem),

          type: getMediaType(fullItem),

          url: getMediaUrl(fullItem),

          category: getCategory(fullItem),

          date: getMediaDate(fullItem),
        });
      }
    } catch (error) {
      console.error("Unable to load media item:", error);
    } finally {
      setSelectedLoading(false);
    }
  };

  /* ==========================================================
     Reset filters
  =========================================================== */

  const clearFilters = () => {
    setQuery("");

    setCategory("All");
  };

  /* ==========================================================
     Render
  =========================================================== */

  return (
    <>
      {/* ======================================================
          HEADER
      ======================================================= */}

      <PageHeader
        title="Media Library"
        description="Photos, videos and audio from across the organization — explore by category or search the archive."
      >
        <Breadcrumb
          items={[
            {
              label: "Home",
              to: "/",
            },

            {
              label: "Media",
              to: "/media",
            },

            {
              label: tabMeta[activeTab].title,
            },
          ]}
        />
      </PageHeader>

      {/* ======================================================
          MEDIA LIBRARY
      ======================================================= */}

      <section className="py-12 sm:py-16" aria-label="Media library">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* ==================================================
              TOOLBAR
          =================================================== */}

          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <Tabs tabs={tabs} active={activeTab} onChange={changeTab} />

            <div className="flex flex-1 flex-col gap-3 sm:flex-row lg:justify-end">
              {/* Search */}

              <div className="relative sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />

                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search media…"
                  aria-label="Search media"
                  className="pl-10"
                />
              </div>

              {/* Categories */}

              <div className="flex flex-wrap gap-2">
                {categoriesForTab.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={category === cat}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                      category === cat
                        ? "border-brand-700 bg-brand-700 text-white"
                        : "border-line bg-white text-muted hover:border-brand-300 hover:text-ink"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ==================================================
              ERROR
          =================================================== */}

          {error && !loading && (
            <div className="mt-8">
              <EmptyState
                icon={ImageIcon}
                title="Unable to load media"
                description={
                  error?.message ||
                  "Something went wrong while loading the media library."
                }
                action={
                  <Button variant="outline" onClick={refetch}>
                    Try again
                  </Button>
                }
              />
            </div>
          )}

          {/* ==================================================
              LOADING
          =================================================== */}

          {loading && (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          )}

          {/* ==================================================
              EMPTY
          =================================================== */}

          {!loading && !error && normalizedItems.length === 0 && (
            <div className="py-10">
              <EmptyState
                icon={
                  activeTab === "photos"
                    ? ImageIcon
                    : activeTab === "videos"
                      ? Video
                      : Music2
                }
                title={`No ${tabMeta[activeTab].title.toLowerCase()} found`}
                description="No published media items match your search or category."
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          )}

          {/* ==================================================
              PHOTO / VIDEO GRID
          =================================================== */}

          {!loading &&
            !error &&
            activeTab !== "audio" &&
            normalizedItems.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {normalizedItems.map((item, index) => (
                  <Reveal
                    key={item.id || `${item.type}-${index}`}
                    delay={(index % 6) * 70}
                  >
                    <MediaCard item={item} index={index} onOpen={openMedia} />
                  </Reveal>
                ))}
              </div>
            )}

          {/* ==================================================
              AUDIO GRID
          =================================================== */}

          {!loading &&
            !error &&
            activeTab === "audio" &&
            normalizedItems.length > 0 && (
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {normalizedItems.map((item, index) => (
                  <AudioCard
                    key={item.id || `audio-${index}`}
                    item={item}
                    index={index}
                    onOpen={openMedia}
                  />
                ))}
              </div>
            )}
        </div>
      </section>

      {/* ======================================================
          VIEWER
      ======================================================= */}

      {selected && (
        <MediaViewer item={selected} onClose={() => setSelected(null)} />
      )}

      {/* ======================================================
          LOADING OVERLAY FOR DETAIL
      ======================================================= */}

      {selectedLoading && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-5 z-[100] flex justify-center"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-muted shadow-lg">
            <Spinner className="h-4 w-4 text-brand-600" />
            Loading media details…
          </div>
        </div>
      )}
    </>
  );
}
