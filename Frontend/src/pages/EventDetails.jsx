import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Clock,
  MapPin,
  CalendarDays,
  ArrowLeft,
  ArrowRight,
  Users,
  ExternalLink,
  Map,
  Building2,
} from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";
import { getEvent, getEvents } from "../services/eventService.js";
import { useAsync } from "../hooks/useAsync.js";
import { formatDate, formatTime } from "../utils/helpers.js";
import { useToast } from "../context/ToastContext.jsx";

import {
  Breadcrumb,
  Button,
  Badge,
  Spinner,
  EmptyState,
  Reveal,
} from "../components/common/ui.jsx";

import EventCard from "../components/events/EventCard.jsx";

/* ============================================================
   Helpers
============================================================ */

const getText = (value) => String(value ?? "").trim();

const getEventId = (event) => {
  return event?._id || event?.id || null;
};

const getEventTitle = (event) => {
  return getText(event?.title) || "Event";
};

const getEventStartDate = (event) => {
  return event?.startDate || event?.date || null;
};

const getEventEndDate = (event) => {
  return event?.endDate || event?.startDate || event?.date || null;
};

const getStartTime = (event) => {
  if (event?.startTime) {
    return event.startTime;
  }

  return event?.date ? formatTime(event.date) : "";
};

const getEndTime = (event) => {
  if (event?.endTime) {
    return event.endTime;
  }

  return event?.endDate ? formatTime(event.endDate) : "";
};

const getCategory = (event) => {
  return getText(event?.category) || "General";
};

const getLocation = (event) => {
  return (
    getText(event?.location) ||
    getText(event?.venue) ||
    "Location to be announced"
  );
};

const getAddress = (event) => {
  return getText(event?.address) || getText(event?.location) || "";
};

const getDescription = (event) => {
  return (
    getText(event?.description) ||
    getText(event?.excerpt) ||
    "Event details will be available soon."
  );
};

const getCity = (event) => {
  return getText(event?.city);
};

const getOrganizer = (event) => {
  return getText(event?.organizer);
};

const getImage = (event) => {
  return (
    getText(event?.image) ||
    getText(event?.imageUrl) ||
    getText(event?.thumbnail) ||
    ""
  );
};

const getRegistrationUrl = (event) => {
  const value = getText(event?.registrationUrl);

  if (!value) {
    return "";
  }

  return value;
};

const isExternalUrl = (url) => {
  return /^https?:\/\//i.test(url);
};

const buildMapsUrl = (event) => {
  const address = [getLocation(event), getAddress(event), getCity(event)]
    .filter(Boolean)
    .join(", ");

  if (!address) {
    return "";
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    address,
  )}`;
};

const formatEventDate = (value) => {
  if (!value) {
    return "Date to be announced";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return getText(value) || "Date to be announced";
  }

  return formatDate(value);
};

const formatSidebarMonthYear = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
};

/* ============================================================
   Event Details
============================================================ */

export default function EventDetails() {
  const { eventId } = useParams();

  const { toast } = useToast();

  /* ----------------------------------------------------------
     Load event from backend
  ---------------------------------------------------------- */

  const {
    data: event,
    loading,
    error,
  } = useAsync(() => getEvent(eventId), [eventId]);

  /* ----------------------------------------------------------
     Load upcoming events from backend
  ---------------------------------------------------------- */

  const { data: upcomingEvents } = useAsync(
    () => getEvents({ status: "upcoming" }),
    [],
  );

  /* ----------------------------------------------------------
     Normalized event values
  ---------------------------------------------------------- */

  const startDate = getEventStartDate(event);
  const endDate = getEventEndDate(event);

  const title = getEventTitle(event);
  const category = getCategory(event);
  const location = getLocation(event);
  const address = getAddress(event);
  const city = getCity(event);
  const organizer = getOrganizer(event);
  const description = getDescription(event);
  const image = getImage(event);
  const registrationUrl = getRegistrationUrl(event);
  const mapsUrl = buildMapsUrl(event);

  const startTime = getStartTime(event);
  const endTime = getEndTime(event);

  /* ----------------------------------------------------------
     Other events
  ---------------------------------------------------------- */

  const otherEvents = useMemo(() => {
    if (!Array.isArray(upcomingEvents)) {
      return [];
    }

    const currentId = getEventId(event);

    return upcomingEvents
      .filter((item) => {
        const itemId = getEventId(item);

        return itemId && itemId !== currentId;
      })
      .slice(0, 3);
  }, [upcomingEvents, event]);

  /* ----------------------------------------------------------
     SEO
  ---------------------------------------------------------- */

  useSEO({
    title: event ? title : "Event",
    description:
      event?.description || event?.excerpt || "Event details and information.",
  });

  /* ----------------------------------------------------------
     Registration
  ---------------------------------------------------------- */

  const handleRegistration = () => {
    if (!registrationUrl) {
      toast.info("Registration is not available for this event yet.");

      return;
    }

    if (isExternalUrl(registrationUrl)) {
      window.open(registrationUrl, "_blank", "noopener,noreferrer");

      return;
    }

    window.location.href = registrationUrl;
  };

  /* ----------------------------------------------------------
     Maps
  ---------------------------------------------------------- */

  const handleMaps = () => {
    if (!mapsUrl) {
      toast.info("Map location is not available for this event yet.");

      return;
    }

    window.open(mapsUrl, "_blank", "noopener,noreferrer");
  };

  /* ==========================================================
     Loading
  ========================================================== */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-8 w-8 text-brand-600" />

          <p className="text-sm text-muted">Loading event…</p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     Error
  ========================================================== */

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={CalendarDays}
          title="Could not load this event"
          description={
            error?.message || "An error occurred while loading this event."
          }
          action={
            <Button to="/events" variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to events
            </Button>
          }
        />
      </div>
    );
  }

  /* ==========================================================
     Not found
  ========================================================== */

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={CalendarDays}
          title="Event not found"
          description="This event may have been removed or the link is incorrect."
          action={
            <Button to="/events" variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to events
            </Button>
          }
        />
      </div>
    );
  }

  const dateObject = startDate ? new Date(startDate) : null;

  const dateNumber =
    dateObject && !Number.isNaN(dateObject.getTime())
      ? dateObject.getDate()
      : "—";

  /* ==========================================================
     Render
  ========================================================== */

  return (
    <>
      {/* ======================================================
          HERO
      ======================================================= */}

      <header className="relative overflow-hidden bg-brand-950 pattern-stars-light">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <Breadcrumb
            items={[
              {
                label: "Home",
                to: "/",
              },
              {
                label: "Events",
                to: "/events",
              },
              {
                label: title,
              },
            ]}
          />

          <Reveal>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Badge variant="gold">{category}</Badge>

              <Badge variant="light">{formatEventDate(startDate)}</Badge>

              {event.featured === true && (
                <Badge variant="light">Featured</Badge>
              )}
            </div>

            <h1 className="mt-5 max-w-4xl font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">
              {title}
            </h1>

            <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/70">
              {/* Date */}

              <li className="flex items-center gap-2">
                <CalendarDays
                  className="h-4 w-4 text-gold-300"
                  aria-hidden="true"
                />

                {formatEventDate(startDate)}
              </li>

              {/* Time */}

              {(startTime || endTime) && (
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gold-300" aria-hidden="true" />

                  {startTime || "Time TBA"}

                  {endTime ? ` — ${endTime}` : ""}
                </li>
              )}

              {/* Location */}

              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gold-300" aria-hidden="true" />

                {location}
              </li>
            </ul>

            {city && <p className="mt-3 text-sm text-white/50">{city}</p>}

            {/* Actions */}

            <div className="mt-8 flex flex-wrap gap-3">
              {registrationUrl ? (
                <Button variant="gold" size="lg" onClick={handleRegistration}>
                  Register for this event
                  <ExternalLink className="h-5 w-5" aria-hidden="true" />
                </Button>
              ) : (
                <Button variant="gold" size="lg" onClick={handleRegistration}>
                  Registration
                  <Users className="h-5 w-5" aria-hidden="true" />
                </Button>
              )}

              <Button variant="outline-light" size="lg" to="/events">
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                All events
              </Button>
            </div>
          </Reveal>
        </div>
      </header>

      {/* ======================================================
          MAIN CONTENT
      ======================================================= */}

      <section className="py-14 sm:py-16">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          {/* ==================================================
              MAIN COLUMN
          =================================================== */}

          <div className="lg:col-span-2">
            {/* Event image */}

            {image && (
              <Reveal>
                <div className="overflow-hidden rounded-3xl border border-line bg-white">
                  <img
                    src={image}
                    alt={title}
                    className="aspect-video w-full object-cover"
                    loading="lazy"
                  />
                </div>
              </Reveal>
            )}

            {/* About */}

            <Reveal delay={image ? 80 : 0}>
              <div className={image ? "mt-10" : ""}>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  About this event
                </h2>

                <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">
                  {description}
                </p>
              </div>
            </Reveal>

            {/* Event information */}

            <Reveal delay={120}>
              <div className="mt-10">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Event information
                </h2>

                <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white">
                  {/* Date */}

                  <div className="flex gap-4 p-5">
                    <CalendarDays
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                      aria-hidden="true"
                    />

                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                        Date
                      </dt>

                      <dd className="mt-1 text-sm text-ink">
                        {formatEventDate(startDate)}

                        {endDate &&
                          startDate &&
                          new Date(endDate).toDateString() !==
                            new Date(startDate).toDateString() && (
                            <> — {formatEventDate(endDate)}</>
                          )}
                      </dd>
                    </div>
                  </div>

                  {/* Time */}

                  {(startTime || endTime) && (
                    <div className="flex gap-4 p-5">
                      <Clock
                        className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                        aria-hidden="true"
                      />

                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                          Time
                        </dt>

                        <dd className="mt-1 text-sm text-ink">
                          {startTime || "Time to be announced"}

                          {endTime ? ` — ${endTime}` : ""}
                        </dd>
                      </div>
                    </div>
                  )}

                  {/* Location */}

                  <div className="flex gap-4 p-5">
                    <MapPin
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                      aria-hidden="true"
                    />

                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                        Location
                      </dt>

                      <dd className="mt-1 text-sm text-ink">
                        {location}

                        {city && <span className="text-muted"> · {city}</span>}
                      </dd>

                      {address && address !== location && (
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {address}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Organizer */}

                  {organizer && (
                    <div className="flex gap-4 p-5">
                      <Building2
                        className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                        aria-hidden="true"
                      />

                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                          Organizer
                        </dt>

                        <dd className="mt-1 text-sm text-ink">{organizer}</dd>
                      </div>
                    </div>
                  )}

                  {/* Category */}

                  <div className="flex gap-4 p-5">
                    <Users
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                      aria-hidden="true"
                    />

                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                        Category
                      </dt>

                      <dd className="mt-1 text-sm capitalize text-ink">
                        {category}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </Reveal>
          </div>

          {/* ==================================================
              SIDEBAR
          =================================================== */}

          <aside className="space-y-5">
            {/* Date card */}

            <Reveal delay={100}>
              <div className="rounded-2xl border border-line bg-white p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
                  Event date
                </p>

                <p className="mt-2 flex items-baseline gap-3">
                  <span className="font-display text-4xl font-semibold text-brand-800">
                    {dateNumber}
                  </span>

                  <span className="text-sm text-muted">
                    {formatSidebarMonthYear(startDate)}
                  </span>
                </p>

                <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Time</dt>

                    <dd className="text-right font-medium text-ink">
                      {startTime || "TBA"}

                      {endTime ? ` — ${endTime}` : ""}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Category</dt>

                    <dd className="text-right font-medium capitalize text-ink">
                      {category}
                    </dd>
                  </div>

                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Registration</dt>

                    <dd
                      className={`text-right font-medium ${
                        registrationUrl ? "text-brand-700" : "text-muted"
                      }`}
                    >
                      {registrationUrl ? "Open" : "Not available"}
                    </dd>
                  </div>
                </dl>
              </div>
            </Reveal>

            {/* Location card */}

            <Reveal delay={140}>
              <div className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="pattern-stars flex h-36 items-center justify-center bg-brand-50">
                  <MapPin
                    className="h-8 w-8 text-brand-400"
                    aria-hidden="true"
                  />
                </div>

                <div className="p-5">
                  <p className="font-semibold text-ink">{location}</p>

                  {address && (
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {address}
                    </p>
                  )}

                  {city && <p className="mt-1 text-xs text-muted">{city}</p>}

                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 w-full"
                    onClick={handleMaps}
                    disabled={!mapsUrl}
                  >
                    <Map className="h-4 w-4" aria-hidden="true" />

                    {mapsUrl ? "Open in maps" : "Map unavailable"}
                  </Button>
                </div>
              </div>
            </Reveal>

            {/* Registration information */}

            <Reveal delay={180}>
              <div className="rounded-2xl border border-line bg-parchment p-5">
                <div className="flex gap-3">
                  <Users
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />

                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Registration
                    </p>

                    {registrationUrl ? (
                      <>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          Registration is available for this event.
                        </p>

                        <button
                          type="button"
                          onClick={handleRegistration}
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-900"
                        >
                          Register now
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </>
                    ) : (
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        Registration information has not been published for this
                        event yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </aside>
        </div>
      </section>

      {/* ======================================================
          OTHER UPCOMING EVENTS
      ======================================================= */}

      {otherEvents.length > 0 && (
        <section
          className="bg-white py-14 sm:py-16"
          aria-labelledby="more-events"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <h2
                id="more-events"
                className="font-display text-2xl font-semibold text-ink"
              >
                More upcoming events
              </h2>

              <p className="mt-2 max-w-2xl text-sm text-muted">
                Discover other upcoming programmes and gatherings.
              </p>
            </Reveal>

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {otherEvents.map((item, index) => {
                const id =
                  getEventId(item) || `${item?.slug || "event"}-${index}`;

                return (
                  <Reveal key={id} delay={index * 80}>
                    <EventCard event={item} />
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ======================================================
          BOTTOM NAVIGATION
      ======================================================= */}

      <section className="py-10">
        <div className="mx-auto flex max-w-5xl justify-center px-4 sm:px-6 lg:px-8">
          <Link
            to="/events"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Browse all events
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
