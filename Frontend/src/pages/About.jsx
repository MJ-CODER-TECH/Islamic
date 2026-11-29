import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  Target,
  Users,
  ArrowRight,
  Quote,
  CalendarDays,
} from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";
import { getAboutSections } from "../services/aboutService.js";

import {
  PageHeader,
  Breadcrumb,
  SectionHeading,
  Reveal,
  Button,
  Badge,
  InitialsAvatar,
  Card,
} from "../components/common/ui.jsx";

const normalizeHtml = (html) => {
  if (!html) return "";

  return String(html).trim();
};

const getActiveMembers = (members) => {
  if (!Array.isArray(members)) {
    return [];
  }

  return members
    .filter(
      (member) =>
        member && member.status !== "inactive" && member.status !== "disabled",
    )
    .sort((a, b) => Number(a?.order ?? 0) - Number(b?.order ?? 0));
};

const getInitialsName = (member) => {
  return member?.name || member?.designation || "Leader";
};

const getMemberPhoto = (member) => {
  const photo = member?.photo;

  if (typeof photo === "string") {
    return photo;
  }

  if (photo && typeof photo === "object") {
    return photo.url || photo.fileUrl || photo.imageUrl || photo.src || null;
  }

  return null;
};

/*
 * Illustrative fallback only.
 *
 * This is displayed only when:
 * Admin → Organization → About Us → History / Journey
 * does not contain any content.
 *
 * These milestones are NOT presented as verified history.
 */
const ILLUSTRATIVE_JOURNEY = [
  {
    year: "1998",
    title: "First study circle",
    description:
      "A small weekly gathering for Quran and tafsir in a rented room.",
  },
  {
    year: "2004",
    title: "First community center",
    description:
      "The doors of the first center open for daily prayers and classes.",
  },
  {
    year: "2011",
    title: "Quran school expansion",
    description:
      "A structured children's Quran school launches with a full curriculum.",
  },
  {
    year: "2017",
    title: "Digital library",
    description: "Lectures and articles published online for the first time.",
  },
  {
    year: "2024",
    title: "Mobile app launch",
    description:
      "The official app brings Quran, prayer times and programs to mobile.",
  },
  {
    year: "2026",
    title: "A new digital home",
    description: "The new website unifies all programs, content and centers.",
  },
];

export default function About() {
  useSEO({
    title: "About Us",
    description:
      "Learn about Sunni Dawate Islami, including our mission, vision, values and leadership.",
  });

  const [sections, setSections] = useState({
    about: {},
    mission: {},
    vision: {},
    values: {},
    leadership: {},
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------------------------------------------------------
  // LOAD ABOUT DATA
  // ---------------------------------------------------------

  useEffect(() => {
    let active = true;

    const loadAbout = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getAboutSections();

        if (!active) {
          return;
        }

        setSections({
          about: data?.about || {},
          mission: data?.mission || {},
          vision: data?.vision || {},
          values: data?.values || {},
          leadership: data?.leadership || {},
        });
      } catch (err) {
        if (!active) {
          return;
        }

        setError(err?.message || "Unable to load About information.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAbout();

    return () => {
      active = false;
    };
  }, []);

  const about = sections.about || {};
  const mission = sections.mission || {};
  const vision = sections.vision || {};
  const values = sections.values || {};
  const leadership = sections.leadership || {};

  const aboutContent = normalizeHtml(about.content);

  const missionContent = normalizeHtml(mission.content);

  const visionContent = normalizeHtml(vision.content);

  const historyContent = normalizeHtml(about.history);

  // ---------------------------------------------------------
  // VALUES
  // ---------------------------------------------------------

  const valueItems = useMemo(() => {
    if (!Array.isArray(values.items)) {
      return [];
    }

    return values.items.filter(Boolean);
  }, [values.items]);

  // ---------------------------------------------------------
  // LEADERSHIP
  // ---------------------------------------------------------

  const leadershipMembers = useMemo(
    () => getActiveMembers(leadership.members),
    [leadership.members],
  );

  const hasManagedJourney = Boolean(historyContent);

  return (
    <>
      {/* =====================================================
          PAGE HEADER
      ====================================================== */}

      <PageHeader
        title="About Sunni Dawate Islami"
        description="Learn about our mission, vision, values and leadership."
      >
        <Breadcrumb
          items={[
            {
              label: "Home",
              to: "/",
            },
            {
              label: "About",
            },
          ]}
        />
      </PageHeader>

      {/* =====================================================
          LOADING
      ====================================================== */}

      {loading && (
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse space-y-6">
              <div className="mx-auto h-5 w-32 rounded bg-slate-200" />

              <div className="mx-auto h-10 max-w-xl rounded bg-slate-200" />

              <div className="mx-auto h-4 max-w-2xl rounded bg-slate-200" />

              <div className="grid gap-6 pt-8 md:grid-cols-2">
                <div className="h-64 rounded-3xl bg-slate-100" />

                <div className="h-64 rounded-3xl bg-slate-100" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          ERROR
      ====================================================== */}

      {!loading && error && (
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <Card className="p-8 text-center">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Unable to load About information
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-muted">{error}</p>

              <Button className="mt-6" onClick={() => window.location.reload()}>
                Try again
              </Button>
            </Card>
          </div>
        </section>
      )}

      {/* =====================================================
          MAIN CONTENT
      ====================================================== */}

      {!loading && !error && (
        <>
          {/* =================================================
              1. WHO WE ARE
          ================================================== */}

          <section className="py-20 sm:py-24" aria-labelledby="who-we-are">
            <div className="mx-auto grid max-w-7xl items-start gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
              <Reveal>
                <SectionHeading
                  eyebrow="Who We Are"
                  title={about.title || "Sunni Dawate Islami"}
                  description={
                    about.subtitle ||
                    "An Islamic organisation working to make authentic Islamic knowledge accessible through education, worship, community and service."
                  }
                />

                {aboutContent ? (
                  <div
                    className="prose-article mt-5 leading-relaxed text-muted"
                    dangerouslySetInnerHTML={{
                      __html: aboutContent,
                    }}
                  />
                ) : (
                  <p className="mt-5 leading-relaxed text-muted">
                    Sunni Dawate Islami is committed to Islamic learning and the
                    promotion of Quran and Sunnah through its educational and
                    community activities.
                  </p>
                )}

                <div className="mt-8 flex flex-wrap gap-2">
                  {["Quran", "Sunnah", "Education", "Community", "Service"].map(
                    (tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ),
                  )}
                </div>
              </Reveal>

              <Reveal delay={120}>
                <figure className="relative overflow-hidden rounded-3xl bg-brand-950 p-8 pattern-stars-light sm:p-10">
                  <Quote className="h-8 w-8 text-gold-400" aria-hidden="true" />

                  <blockquote
                    className="mt-6 font-arabic text-2xl leading-loose text-white/90"
                    dir="rtl"
                    lang="ar"
                  >
                    خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ
                  </blockquote>

                  <figcaption className="mt-6 border-t border-white/10 pt-5">
                    <p className="font-display text-xl text-white">
                      “The best of you are those who learn the Quran and teach
                      it.”
                    </p>

                    <p className="mt-1 text-sm text-white/55">
                      — Hadith, Sahih al-Bukhari
                    </p>
                  </figcaption>
                </figure>
              </Reveal>
            </div>
          </section>

          {/* =================================================
              2. MISSION & VISION
          ================================================== */}

          <section
            className="bg-slate-50 py-20 sm:py-24"
            aria-labelledby="mission-vision"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <Reveal>
                <SectionHeading
                  align="center"
                  eyebrow="Purpose"
                  title="Our Mission & Vision"
                  description="The organisation's mission and vision as maintained in the website administration."
                />
              </Reveal>

              <div className="mt-14 grid gap-6 md:grid-cols-2">
                {/* Mission */}

                <Reveal>
                  <Card hover className="h-full p-8">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Target className="h-6 w-6" aria-hidden="true" />
                    </span>

                    <h2 className="mt-6 font-display text-2xl font-semibold text-ink">
                      {mission.title || "Our Mission"}
                    </h2>

                    {missionContent ? (
                      <div
                        className="prose-article mt-4 leading-relaxed text-muted"
                        dangerouslySetInnerHTML={{
                          __html: missionContent,
                        }}
                      />
                    ) : (
                      <p className="mt-4 text-sm text-muted">
                        Mission information has not been added yet.
                      </p>
                    )}

                    {Array.isArray(mission.points) &&
                      mission.points.length > 0 && (
                        <ul className="mt-6 space-y-3">
                          {mission.points.map((point, index) => (
                            <li
                              key={`${index}-${String(point)}`}
                              className="flex gap-3 text-sm leading-relaxed text-muted"
                            >
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />

                              <span>
                                {typeof point === "string"
                                  ? point
                                  : point?.text || point?.title || ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                  </Card>
                </Reveal>

                {/* Vision */}

                <Reveal delay={100}>
                  <Card hover className="h-full p-8">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-100 text-gold-600">
                      <Eye className="h-6 w-6" aria-hidden="true" />
                    </span>

                    <h2 className="mt-6 font-display text-2xl font-semibold text-ink">
                      {vision.title || "Our Vision"}
                    </h2>

                    {visionContent ? (
                      <div
                        className="prose-article mt-4 leading-relaxed text-muted"
                        dangerouslySetInnerHTML={{
                          __html: visionContent,
                        }}
                      />
                    ) : (
                      <p className="mt-4 text-sm text-muted">
                        Vision information has not been added yet.
                      </p>
                    )}

                    {Array.isArray(vision.points) &&
                      vision.points.length > 0 && (
                        <ul className="mt-6 space-y-3">
                          {vision.points.map((point, index) => (
                            <li
                              key={`${index}-${String(point)}`}
                              className="flex gap-3 text-sm leading-relaxed text-muted"
                            >
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />

                              <span>
                                {typeof point === "string"
                                  ? point
                                  : point?.text || point?.title || ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                  </Card>
                </Reveal>
              </div>
            </div>
          </section>

          {/* =================================================
              3. OUR VALUES
          ================================================== */}

          <section className="py-20 sm:py-24" aria-labelledby="our-values">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <Reveal>
                <SectionHeading
                  align="center"
                  eyebrow="Our Values"
                  title={values.title || "The principles behind our work"}
                  description={
                    values.intro ||
                    "Our values guide the way we learn, teach and serve."
                  }
                />
              </Reveal>

              {valueItems.length > 0 ? (
                <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {valueItems.map((value, index) => {
                    const title =
                      typeof value === "string"
                        ? value
                        : value?.title || value?.name || "";

                    const description =
                      typeof value === "string"
                        ? ""
                        : value?.description || value?.content || "";

                    return (
                      <Reveal
                        key={`${title}-${index}`}
                        delay={(index % 3) * 90}
                      >
                        <Card hover className="h-full p-7">
                          <p className="font-display text-lg font-semibold text-gold-500">
                            {String(index + 1).padStart(2, "0")}
                          </p>

                          <h3 className="mt-3 font-display text-2xl font-semibold text-ink">
                            {title || `Value ${index + 1}`}
                          </h3>

                          {description && (
                            <div
                              className="prose-article mt-2.5 text-sm leading-relaxed text-muted"
                              dangerouslySetInnerHTML={{
                                __html: description,
                              }}
                            />
                          )}
                        </Card>
                      </Reveal>
                    );
                  })}
                </div>
              ) : (
                <Reveal delay={100}>
                  <Card className="mx-auto mt-12 max-w-3xl p-8 text-center">
                    <p className="text-sm leading-relaxed text-muted">
                      Our values information is being prepared and will be
                      published here once the organisation adds the individual
                      value items.
                    </p>
                  </Card>
                </Reveal>
              )}
            </div>
          </section>

          {/* =================================================
    4. OUR JOURNEY
================================================== */}

          <section
            className="bg-white py-20 sm:py-24"
            aria-labelledby="our-journey"
          >
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
              <Reveal>
                <SectionHeading
                  align="center"
                  eyebrow="Our Journey"
                  title="Milestones along the way"
                  description="The organisation's history and journey as maintained in the website administration."
                />
              </Reveal>

              <div className="relative mt-14">
                {/* Timeline line */}
                <div
                  className="absolute left-[15px] top-0 hidden h-full w-px bg-line sm:block"
                  aria-hidden="true"
                />

                <article className="relative sm:pl-14">
                  {/* Timeline dot */}
                  <span
                    className="absolute left-0 top-1 hidden h-8 w-8 items-center justify-center rounded-full border-2 border-gold-400 bg-white sm:flex"
                    aria-hidden="true"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-700" />
                  </span>

                  {/* Year */}
                  <Reveal>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
                      1992
                    </p>

                    <h3 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
                      The Beginning
                    </h3>
                  </Reveal>

                  {/* History content */}
                  <Reveal delay={80}>
                    {about.history ? (
                      <div className="mt-6 rounded-2xl border border-line bg-slate-50/70 p-6 shadow-sm sm:p-8">
                        <div
                          className="prose-article text-sm leading-8 text-muted sm:text-base"
                          dangerouslySetInnerHTML={{
                            __html: about.history,
                          }}
                        />
                      </div>
                    ) : (
                      <div className="mt-6 rounded-2xl border border-dashed border-line bg-slate-50/60 p-6 sm:p-8">
                        <p className="text-sm leading-relaxed text-muted">
                          The organisation's history and journey will be
                          published here once officially provided by the
                          organisation.
                        </p>
                      </div>
                    )}
                  </Reveal>
                </article>
              </div>
            </div>
          </section>

          {/* =================================================
              5. LEADERSHIP
          ================================================== */}

          <section
            className="bg-slate-50 py-20 sm:py-24"
            aria-labelledby="leadership"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <Reveal>
                <SectionHeading
                  align="center"
                  eyebrow="Leadership"
                  title={leadership.title || "Leadership"}
                  description={
                    leadership.intro ||
                    "Leadership information maintained by the organisation."
                  }
                />
              </Reveal>

              {leadershipMembers.length > 0 ? (
                <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {leadershipMembers.map((person, index) => {
                    const photo = getMemberPhoto(person);

                    return (
                      <Reveal
                        key={
                          person._id || person.id || `${person.name}-${index}`
                        }
                        delay={(index % 3) * 90}
                      >
                        <Card className="flex h-full flex-col items-center p-8 text-center">
                          {photo ? (
                            <img
                              src={photo}
                              alt={person.name || "Leadership"}
                              className="h-20 w-20 rounded-full object-cover"
                            />
                          ) : (
                            <InitialsAvatar
                              name={getInitialsName(person)}
                              className="h-20 w-20 text-2xl"
                            />
                          )}

                          <h3 className="mt-5 font-display text-xl font-semibold text-ink">
                            {person.name || "Leadership Member"}
                          </h3>

                          {person.designation && (
                            <Badge variant="gold" className="mt-2">
                              {person.designation}
                            </Badge>
                          )}

                          {person.bio && (
                            <p className="mt-4 text-sm leading-relaxed text-muted">
                              {person.bio}
                            </p>
                          )}
                        </Card>
                      </Reveal>
                    );
                  })}
                </div>
              ) : (
                <Reveal delay={100}>
                  <Card className="mx-auto mt-12 max-w-3xl p-8 text-center">
                    <Users
                      className="mx-auto h-10 w-10 text-brand-700"
                      aria-hidden="true"
                    />

                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      Leadership profiles will be published here once they are
                      added by the organisation.
                    </p>
                  </Card>
                </Reveal>
              )}
            </div>
          </section>

          {/* =================================================
              6. CTA
          ================================================== */}

          <section className="py-20 sm:py-24">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
              <Reveal>
                <div className="rounded-3xl bg-brand-950 p-10 text-center pattern-stars-light sm:p-14">
                  <h2 className="font-display text-3xl font-semibold text-white sm:text-4xl">
                    Learn, connect and serve
                  </h2>

                  <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/60">
                    Explore Islamic knowledge, visit a centre or get in touch
                    with Sunni Dawate Islami.
                  </p>

                  <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Button to="/contact" variant="gold">
                      Get in touch
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>

                    <Button to="/centers" variant="outline-light">
                      Find a center
                    </Button>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        </>
      )}
    </>
  );
}
