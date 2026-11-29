import { useMemo, useRef, useState } from "react";
import { Play, Search, Headphones } from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";
import { getLectures } from "../services/lectureService.js";
import { lectureCategories } from "../data/site.js";
import { useAsync } from "../hooks/useAsync.js";
import { formatDuration, formatDate } from "../utils/helpers.js";

import {
  PageHeader,
  Breadcrumb,
  Tabs,
  Spinner,
  EmptyState,
  Button,
  Input,
  Reveal,
} from "../components/common/ui.jsx";

import LecturePlayer from "../components/lectures/LecturePlayer.jsx";

const getId = (lecture) => lecture?.id || lecture?._id;

const getDate = (lecture) =>
  lecture?.publishedAt || lecture?.date || lecture?.createdAt || null;

const getSpeaker = (lecture) => lecture?.speaker || lecture?.speakerName || "";

const getSeries = (lecture) => lecture?.series || lecture?.seriesName || "";

export default function Lectures() {
  useSEO({
    title: "Lectures",
    description:
      "Listen to tafsir, seerah, fiqh and spiritual lectures from Sunni Dawate Islami — with a full audio player and playlist.",
  });

  const { data: lectures, loading, error } = useAsync(() => getLectures(), []);

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [currentId, setCurrentId] = useState(null);

  const playerRef = useRef(null);

  const lectureList = Array.isArray(lectures) ? lectures : [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return lectureList.filter((lecture) => {
      const speaker = getSpeaker(lecture);
      const series = getSeries(lecture);

      const matchesCategory =
        category === "All" || lecture.category === category;

      const matchesQuery =
        !q ||
        lecture.title?.toLowerCase().includes(q) ||
        speaker.toLowerCase().includes(q) ||
        series.toLowerCase().includes(q);

      return matchesCategory && matchesQuery;
    });
  }, [lectureList, category, query]);

  const playlist = filtered.length > 0 ? filtered : lectureList;

  const playLecture = (id) => {
    setCurrentId(id);

    playerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <>
      <PageHeader
        title="Lectures & Audio"
        description="Tafsir, seerah, fiqh and reminders — taught by our scholars and teachers. Press play and listen."
      >
        <Breadcrumb
          items={[{ label: "Home", to: "/" }, { label: "Lectures" }]}
        />
      </PageHeader>

      <section className="py-12 sm:py-16" aria-label="Lecture library">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Player */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          ) : error ? (
            <div className="py-10 text-center text-sm text-red-600">
              Could not load lectures.
            </div>
          ) : (
            playlist.length > 0 && (
              <Reveal>
                <div ref={playerRef} className="scroll-mt-28">
                  <LecturePlayer
                    key={`${playlist
                      .map((lecture) => getId(lecture))
                      .join(",")}::${currentId || "default"}`}
                    lectures={playlist}
                    initialId={currentId || getId(playlist[0])}
                  />
                </div>

                <p className="mt-3 text-center text-xs text-muted">
                  Audio preview interface — streams will be served from{" "}
                  <code className="rounded bg-white px-1.5 py-0.5">
                    GET /api/v1/public/lectures
                  </code>
                  .
                </p>
              </Reveal>
            )
          )}

          {/* Toolbar */}
          <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <Tabs
              tabs={["All", ...lectureCategories]}
              active={category}
              onChange={setCategory}
            />

            <div className="relative lg:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />

              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search lectures, speakers, series…"
                aria-label="Search lectures"
                className="pl-10"
              />
            </div>
          </div>

          {/* Empty */}
          {!loading && !error && filtered.length === 0 && (
            <div className="py-10">
              <EmptyState
                icon={Headphones}
                title="No lectures found"
                description="No lecture matches your search or category. Try a different term."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setCategory("All");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </div>
          )}

          {/* Lecture list */}
          {!loading && !error && filtered.length > 0 && (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {filtered.map((lecture, index) => {
                const lectureId = getId(lecture);

                const speaker = getSpeaker(lecture);

                const series = getSeries(lecture);

                const date = getDate(lecture);

                return (
                  <Reveal
                    key={lectureId || `${lecture.title}-${index}`}
                    delay={(index % 8) * 50}
                  >
                    <article className="group flex h-full items-start gap-4 rounded-2xl border border-line bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.3)]">
                      <button
                        type="button"
                        onClick={() => playLecture(lectureId)}
                        aria-label={`Play ${lecture.title}`}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:bg-brand-700 group-hover:text-white"
                      >
                        <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-600">
                            {lecture.category || "Lecture"}
                          </span>

                          {date && (
                            <span className="text-xs text-muted">
                              {formatDate(date, "short")}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-ink">
                          {lecture.title}
                        </h3>

                        {(speaker || series) && (
                          <p className="mt-1 truncate text-xs text-muted">
                            {speaker}

                            {speaker && series && " · "}

                            {series}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={() => playLecture(lectureId)}
                          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-all duration-300 hover:gap-2.5"
                        >
                          Play · {formatDuration(lecture.duration || 0)}
                        </button>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
