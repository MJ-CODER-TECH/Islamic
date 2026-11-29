import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Headphones,
  CalendarDays,
  Play,
  ChevronRight,
} from "lucide-react";

import { getUpcomingEvents } from "../../data/events.js";
import { articles } from "../../data/news.js";
import { getLectures } from "../../services/lectureService.js";
import { getSurahById } from "../../data/quran.js";

import { formatDate, formatDuration } from "../../utils/helpers.js";

import { useAsync } from "../../hooks/useAsync.js";

import { getEvents } from "../../services/eventService.js";
import { getArticles } from "../../services/newsService.js";

import {
  SectionHeading,
  Reveal,
  Button,
  Badge,
  Spinner,
} from "../common/ui.jsx";

import EventCard from "../events/EventCard.jsx";
import NewsCard from "../news/NewsCard.jsx";

const kahf = getSurahById(18);
const nextEvent = getUpcomingEvents()[0];

export function AboutPreview() {
  return (
    <section className="py-20 sm:py-24" aria-labelledby="about-preview">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <Reveal>
          <div className="relative">
            <div
              className="absolute -left-4 -top-4 h-full w-full rounded-3xl border border-gold-300"
              aria-hidden="true"
            />

            <img
              src="/images/heritage.jpg"
              alt="Islamic geometric pattern representing our heritage of knowledge"
              className="relative h-[420px] w-full rounded-3xl object-cover shadow-[0_24px_60px_-24px_rgba(13,42,36,0.4)]"
              loading="lazy"
            />

            <div className="absolute -bottom-6 left-6 rounded-2xl bg-white p-4 shadow-xl sm:left-8">
              <p className="font-display text-3xl font-semibold text-brand-800">
                Since 1998
              </p>

              <p className="text-xs text-muted">
                Serving the community (placeholder)
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div>
            <SectionHeading
              eyebrow="Who We Are"
              title="A community rooted in faith, built on knowledge"
              description="Sunni Dawate Islami was established to make authentic Islamic knowledge accessible to everyone — through the Quran, the sunnah, and sincere service to our communities."
            />

            <p className="mt-5 leading-relaxed text-muted">
              From regular prayer and Quran classes to conferences, outreach
              programs and digital resources, every initiative is guided by the
              same intention: connecting hearts to the remembrance of Allah and
              to one another.
            </p>

            <ul className="mt-7 space-y-3">
              {[
                "Authentic Quranic and Islamic education for all ages",
                "Community centers open for prayer, learning and support",
                "A growing digital library — lectures, articles and resources",
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm text-ink/80"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400"
                    aria-hidden="true"
                  />

                  {point}
                </li>
              ))}
            </ul>

            <Button to="/about" variant="outline" className="mt-8">
              Read our full story
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function FeaturedContent() {
  const { data: lectureItems, loading: lecturesLoading } = useAsync(
    () => getLectures(),
    [],
  );

  const featuredLecture = Array.isArray(lectureItems) ? lectureItems[0] : null;

  return (
    <section
      className="bg-white py-20 sm:py-24"
      aria-labelledby="featured-content"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              eyebrow="Featured"
              title="This week in knowledge"
              description="A curated selection from our Quran, lectures, events and updates."
            />
          </Reveal>

          <Reveal delay={100}>
            <Button to="/media" variant="ghost" size="sm">
              Explore all content
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {/* =====================================================
              SURAH SPOTLIGHT
          ====================================================== */}

          <Reveal className="lg:col-span-2 lg:row-span-2">
            <Link
              to={`/quran/${kahf.number}`}
              className="group relative flex h-full min-h-[340px] flex-col overflow-hidden rounded-3xl bg-brand-950 p-8 pattern-stars-light transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-24px_rgba(13,42,36,0.5)]"
              aria-label={`Read Surah ${kahf.name}`}
            >
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border border-white/10"
                aria-hidden="true"
              />

              <Badge variant="light">Surah of the week</Badge>

              <h3 className="mt-auto pt-12 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
                {kahf.name} — {kahf.englishName}
              </h3>

              <p
                className="mt-3 font-arabic text-4xl text-gold-300"
                dir="rtl"
                lang="ar"
              >
                {kahf.arabicName}
              </p>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
                Recited every Friday, Surah Al-Kahf carries light between the
                two Fridays and lessons for every age.
              </p>

              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-gold-300 transition-all duration-300 group-hover:gap-3">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Read Surah {kahf.number} — {kahf.ayahs} verses
              </span>
            </Link>
          </Reveal>

          {/* =====================================================
              FEATURED LECTURE — API
          ====================================================== */}

          <Reveal delay={100}>
            <Link
              to="/lectures"
              className="group flex h-full flex-col rounded-3xl border border-line bg-parchment p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_20px_48px_-20px_rgba(13,42,36,0.3)]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-700 text-white">
                <Headphones className="h-5 w-5" aria-hidden="true" />
              </span>

              {lecturesLoading ? (
                <>
                  <div className="mt-5 h-7 w-4/5 animate-pulse rounded-lg bg-brand-100" />

                  <div className="mt-3 h-4 w-3/5 animate-pulse rounded bg-brand-50" />

                  <div className="mt-auto pt-5">
                    <div className="h-5 w-36 animate-pulse rounded bg-brand-50" />
                  </div>
                </>
              ) : featuredLecture ? (
                <>
                  <h3 className="mt-5 font-display text-2xl font-semibold leading-snug text-ink">
                    {featuredLecture.title}
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    {featuredLecture.speaker ||
                      featuredLecture.speakerName ||
                      "Speaker"}

                    {" · "}

                    {formatDuration(Number(featuredLecture.duration) || 0)}
                  </p>

                  <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-brand-700 transition-all duration-300 group-hover:gap-3">
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Listen to the lecture
                  </span>
                </>
              ) : (
                <>
                  <h3 className="mt-5 font-display text-2xl font-semibold leading-snug text-ink">
                    Lectures & Audio
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    Explore our latest Islamic lectures.
                  </p>

                  <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-brand-700 transition-all duration-300 group-hover:gap-3">
                    <Headphones className="h-4 w-4" aria-hidden="true" />
                    Open lecture library
                  </span>
                </>
              )}
            </Link>
          </Reveal>

          {/* =====================================================
              NEXT EVENT
          ====================================================== */}

          <Reveal delay={180}>
            <Link
              to={nextEvent ? `/events/${nextEvent.slug}` : "/events"}
              className="group flex h-full flex-col rounded-3xl border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_20px_48px_-20px_rgba(13,42,36,0.3)]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-100 text-gold-600">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>

              <Badge variant="gold" className="mt-5 self-start">
                Next event
              </Badge>

              <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-ink">
                {nextEvent?.title || "Upcoming events"}
              </h3>

              <p className="mt-2 text-sm text-muted">
                {nextEvent
                  ? formatDate(nextEvent.startDate || nextEvent.date)
                  : ""}
              </p>

              <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-brand-700 transition-all duration-300 group-hover:gap-3">
                View event
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function UpcomingEventsPreview() {
  const { data: events, loading } = useAsync(
    () => getEvents({ status: "upcoming" }),
    [],
  );

  const visible = (events || []).slice(0, 3);

  return (
    <section className="py-20 sm:py-24" aria-labelledby="upcoming-events">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              eyebrow="Events"
              title="Upcoming programs"
              description="Join us in person or online — conferences, classes and community gatherings."
            />
          </Reveal>

          <Reveal delay={100}>
            <Button to="/events" variant="outline" size="sm">
              View all events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center py-10">
            <Spinner className="h-7 w-7 text-brand-600" />
          </div>
        ) : visible.length > 0 ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((event, index) => {
              const eventId =
                event?.id || event?._id || event?.slug || `event-${index}`;

              return (
                <Reveal key={eventId} delay={index * 90}>
                  <EventCard event={event} />
                </Reveal>
              );
            })}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-line bg-white p-10 text-center">
            <CalendarDays
              className="mx-auto h-8 w-8 text-muted"
              aria-hidden="true"
            />

            <p className="mt-3 text-sm text-muted">
              No upcoming events available yet.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function LatestNewsPreview() {
  const { data: items, loading } = useAsync(() => getArticles(), []);

  const visible = (
    Array.isArray(items) && items.length > 0 ? items : articles
  ).slice(0, 3);

  return (
    <section className="bg-white py-20 sm:py-24" aria-labelledby="latest-news">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              eyebrow="Updates"
              title="Latest news & articles"
              description="Announcements, reflections and reports from across the organization."
            />
          </Reveal>

          <Reveal delay={100}>
            <Button to="/updates" variant="outline" size="sm">
              All updates
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center py-10">
            <Spinner className="h-7 w-7 text-brand-600" />
          </div>
        ) : visible.length > 0 ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((article, index) => {
              const articleId =
                article?.id ||
                article?._id ||
                article?.slug ||
                `article-${index}`;

              return (
                <Reveal key={articleId} delay={index * 90}>
                  <NewsCard article={article} index={index} />
                </Reveal>
              );
            })}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-line bg-white p-10 text-center">
            <BookOpen
              className="mx-auto h-8 w-8 text-muted"
              aria-hidden="true"
            />

            <p className="mt-3 text-sm text-muted">
              No news or articles available yet.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function LecturesPreview() {
  const { data: items, loading } = useAsync(() => getLectures(), []);

  const lectures = Array.isArray(items) ? items : [];

  const visible = lectures.slice(0, 4);

  return (
    <section className="py-20 sm:py-24" aria-labelledby="featured-lectures">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              eyebrow="Lectures"
              title="Listen & reflect"
              description="A selection of tafsir, seerah and reminders from our teachers."
            />
          </Reveal>

          <Reveal delay={100}>
            <Button to="/lectures" variant="outline" size="sm">
              Open the audio library
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center py-10">
            <Spinner className="h-7 w-7 text-brand-600" />
          </div>
        ) : visible.length > 0 ? (
          <Reveal delay={120}>
            <div className="mt-12 overflow-hidden rounded-2xl border border-line bg-white">
              <ul className="divide-y divide-line">
                {visible.map((lecture, index) => {
                  const lectureId =
                    lecture?.id ||
                    lecture?._id ||
                    lecture?.slug ||
                    `lecture-${index}`;

                  const speaker =
                    lecture?.speaker || lecture?.speakerName || "";

                  const category = lecture?.category || "Lecture";

                  return (
                    <li key={lectureId}>
                      <Link
                        to="/lectures"
                        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-parchment"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
                          <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink sm:text-base">
                            {lecture.title}
                          </span>

                          <span className="mt-0.5 block text-xs text-muted">
                            {speaker}

                            {speaker && category ? " · " : ""}

                            {category}

                            {" · "}

                            {formatDuration(Number(lecture.duration) || 0)}
                          </span>
                        </span>

                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-line transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-brand-700"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>
        ) : (
          <div className="mt-12 rounded-2xl border border-line bg-white p-10 text-center">
            <Headphones
              className="mx-auto h-8 w-8 text-muted"
              aria-hidden="true"
            />

            <p className="mt-3 text-sm text-muted">
              No lectures available yet.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
