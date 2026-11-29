import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Archive,
  CalendarDays,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import RowActions from "../../components/common/RowActions";
import Badge, { StatusBadge } from "../../components/common/Badge";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import Tabs from "../../components/common/Tabs";
import { EmptyState } from "../../components/common/States";

import useResource from "../../hooks/useResource";
import eventService from "../../services/eventService";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";

const getId = (event) => {
  return event?.id || event?._id || null;
};

const getStartDate = (event) => {
  return event?.startDate || null;
};

const getEndDate = (event) => {
  return event?.endDate || null;
};

const getEventDate = (event) => {
  return getEndDate(event) || getStartDate(event);
};

const isValidDate = (value) => {
  if (!value) return false;

  const date = new Date(value);

  return !Number.isNaN(date.getTime());
};

const isUpcoming = (event) => {
  if (!isValidDate(getEventDate(event))) return false;

  const eventEnd = new Date(getEventDate(event));

  return (
    eventEnd >= new Date() &&
    event.status !== "draft" &&
    event.status !== "cancelled"
  );
};

const isPast = (event) => {
  if (!isValidDate(getEventDate(event))) return false;

  const eventEnd = new Date(getEventDate(event));

  return (
    eventEnd < new Date() &&
    event.status !== "draft" &&
    event.status !== "cancelled"
  );
};

export function EventList() {
  const {
    items = [],
    loading,
    error,
    refetch,
    update,
    remove,
  } = useResource(eventService);

  const [tab, setTab] = useState("upcoming");
  const [view, setView] = useState("table");
  const [confirm, setConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const toast = useToast();
  const navigate = useNavigate();

  /*
   * Normalize backend records.
   *
   * Backend:
   * _id
   * title
   * description
   * image
   * startDate
   * endDate
   * startTime
   * endTime
   * location
   * address
   * city
   * organizer
   * category
   * registrationUrl
   * status
   * featured
   * publishedAt
   */
  const normalizedItems = useMemo(() => {
    return items.map((event) => ({
      ...event,

      id: getId(event),

      startDate: getStartDate(event),
      endDate: getEndDate(event),

      image: event?.image || null,

      title: event?.title || "Untitled event",

      description: event?.description || "",

      location: event?.location || "",

      address: event?.address || "",

      city: event?.city || "",

      organizer: event?.organizer || "",

      category: event?.category || "Programme",

      startTime: event?.startTime || "",

      endTime: event?.endTime || "",

      registrationUrl: event?.registrationUrl || "",

      status: event?.status || "draft",

      featured: Boolean(event?.featured),

      publishedAt: event?.publishedAt || null,
    }));
  }, [items]);

  /*
   * Event groups
   */
  const groups = useMemo(() => {
    return {
      upcoming: normalizedItems.filter(isUpcoming),

      ongoing: normalizedItems.filter((event) => {
        if (!isValidDate(event.startDate)) return false;

        const now = new Date();

        const start = new Date(event.startDate);

        const end = isValidDate(event.endDate)
          ? new Date(event.endDate)
          : start;

        return (
          start <= now &&
          end >= now &&
          event.status !== "draft" &&
          event.status !== "cancelled"
        );
      }),

      past: normalizedItems.filter(isPast),

      draft: normalizedItems.filter((event) => event.status === "draft"),

      cancelled: normalizedItems.filter(
        (event) => event.status === "cancelled",
      ),
    };
  }, [normalizedItems]);

  const rows = groups[tab] || [];

  /*
   * Publish event
   */
  const handlePublish = async (event) => {
    const id = getId(event);

    if (!id) {
      toast.error("Event ID is missing.");
      return;
    }

    try {
      setActionLoading(`publish-${id}`);

      await update(id, {
        status: "published",
      });

      await refetch();

      toast.success("Event published successfully.");
    } catch (err) {
      toast.error(err?.message || "Unable to publish event.");
    } finally {
      setActionLoading(null);
    }
  };

  /*
   * Cancel event
   *
   * Backend EventService supports:
   * setStatus(id, "cancelled")
   *
   * If your backend later exposes a dedicated
   * /:id/cancel endpoint, this can be switched to it.
   *
   * Currently PATCH/PUT status update is used.
   */
  const handleCancel = (event) => {
    const id = getId(event);

    if (!id) {
      toast.error("Event ID is missing.");
      return;
    }

    setConfirm({
      title: "Cancel this event?",
      message: `“${event.title}” will be marked as cancelled.`,
      onConfirm: async () => {
        try {
          setActionLoading(`cancel-${id}`);

          await update(id, {
            status: "cancelled",
          });

          await refetch();

          toast.success("Event cancelled successfully.");
        } catch (err) {
          toast.error(err?.message || "Unable to cancel event.");
        } finally {
          setActionLoading(null);
          setConfirm(null);
        }
      },
    });
  };

  /*
   * Archive event
   */
  const handleArchive = (event) => {
    const id = getId(event);

    if (!id) {
      toast.error("Event ID is missing.");
      return;
    }

    setConfirm({
      title: "Archive this event?",
      message: `“${event.title}” will be archived.`,
      onConfirm: async () => {
        try {
          setActionLoading(`archive-${id}`);

          await update(id, {
            status: "archived",
          });

          await refetch();

          toast.success("Event archived successfully.");
        } catch (err) {
          toast.error(err?.message || "Unable to archive event.");
        } finally {
          setActionLoading(null);
          setConfirm(null);
        }
      },
    });
  };

  /*
   * Delete event
   */
  const handleDelete = (event) => {
    const id = getId(event);

    if (!id) {
      toast.error("Event ID is missing.");
      return;
    }

    setConfirm({
      title: "Delete this event?",
      message: `“${event.title}” will be permanently deleted.`,
      onConfirm: async () => {
        try {
          setActionLoading(`delete-${id}`);

          await remove(id);

          toast.success("Event deleted successfully.");
        } catch (err) {
          toast.error(err?.message || "Unable to delete event.");
        } finally {
          setActionLoading(null);
          setConfirm(null);
        }
      },
    });
  };

  /*
   * Bulk delete
   *
   * Backend does NOT have /bulk-delete.
   *
   * Therefore individual DELETE requests are sent.
   */
  const handleBulkDelete = (ids, clear) => {
    if (!ids?.length) return;

    setConfirm({
      title: "Delete selected events?",
      message: `${ids.length} event(s) will be permanently deleted.`,
      onConfirm: async () => {
        try {
          setActionLoading("bulk-delete");

          await Promise.all(ids.map((id) => remove(id)));

          clear();

          toast.success(`${ids.length} event(s) deleted successfully.`);
        } catch (err) {
          toast.error(err?.message || "Unable to delete selected events.");
        } finally {
          setActionLoading(null);
          setConfirm(null);
        }
      },
    });
  };

  /*
   * Format event date range
   */
  const renderDateRange = (event) => {
    const start = getStartDate(event);
    const end = getEndDate(event);

    if (!start) return "—";

    if (!end || start === end) {
      return formatDate(start);
    }

    return (
      <div>
        <div>{formatDate(start)}</div>
        <div className="text-xs text-slate-400">to {formatDate(end)}</div>
      </div>
    );
  };

  /*
   * Table columns
   */
  const columns = [
    {
      key: "title",
      header: "Event",
      render: (event) => (
        <div className="min-w-[13rem]">
          <div className="flex items-start gap-3">
            {event.image ? (
              <img
                src={event.image}
                alt=""
                className="h-11 w-11 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-deep">
                <CalendarDays size={18} />
              </div>
            )}

            <div className="min-w-0">
              <p className="truncate font-medium text-forest-900">
                {event.title}
              </p>

              <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                {event.organizer || "No organizer"}
              </p>
            </div>
          </div>
        </div>
      ),
    },

    {
      key: "startDate",
      header: "Date",
      render: renderDateRange,
    },

    {
      key: "startTime",
      header: "Time",
      sortable: false,
      render: (event) => {
        if (!event.startTime && !event.endTime) {
          return "—";
        }

        if (event.startTime && event.endTime) {
          return `${event.startTime} – ${event.endTime}`;
        }

        return event.startTime || event.endTime;
      },
    },

    {
      key: "city",
      header: "City",
      render: (event) => event.city || "—",
    },

    {
      key: "category",
      header: "Category",
      render: (event) => (
        <Badge tone="green">{event.category || "Programme"}</Badge>
      ),
    },

    {
      key: "status",
      header: "Status",
      render: (event) => <StatusBadge status={event.status} />,
    },
  ];

  /*
   * Row actions
   */
  const actions = (event) => {
    const id = getId(event);

    const published = event.status === "published";
    const cancelled = event.status === "cancelled";
    const archived = event.status === "archived";

    const busy = actionLoading !== null;

    return (
      <RowActions
        actions={[
          {
            icon: Pencil,
            label: "Edit",
            disabled: !id || busy,
            onClick: () => navigate(`/events/${id}`),
          },

          {
            icon: Send,
            label: "Publish",
            disabled: !id || published || cancelled || archived || busy,
            loading: actionLoading === `publish-${id}`,
            onClick: () => handlePublish(event),
          },

          {
            icon: XCircle,
            label: "Cancel",
            tone: "danger",
            disabled: !id || cancelled || archived || busy,
            loading: actionLoading === `cancel-${id}`,
            onClick: () => handleCancel(event),
          },

          {
            icon: Archive,
            label: "Archive",
            disabled: !id || archived || busy,
            loading: actionLoading === `archive-${id}`,
            onClick: () => handleArchive(event),
          },

          {
            icon: Trash2,
            label: "Delete",
            tone: "danger",
            disabled: !id || busy,
            loading: actionLoading === `delete-${id}`,
            onClick: () => handleDelete(event),
          },
        ]}
      />
    );
  };

  return (
    <>
      <PageHeader
        title="Events & Programs"
        description="Programme listings shared by the website events page and the mobile app."
        actions={
          <>
            {/* VIEW SWITCHER */}
            <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white">
              <button
                type="button"
                aria-label="Table view"
                title="Table view"
                onClick={() => setView("table")}
                className={`px-3 py-2 transition ${
                  view === "table"
                    ? "bg-emerald-50 text-emerald-deep"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <List size={16} />
              </button>

              <button
                type="button"
                aria-label="Calendar view"
                title="Calendar view"
                onClick={() => setView("calendar")}
                className={`px-3 py-2 transition ${
                  view === "calendar"
                    ? "bg-emerald-50 text-emerald-deep"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                <LayoutGrid size={16} />
              </button>
            </div>

            <Button as={Link} to="/events/new" icon={Plus}>
              Add event
            </Button>
          </>
        }
      />

      {/* TABS */}
      <Tabs
        className="mb-4"
        tabs={[
          {
            value: "upcoming",
            label: "Upcoming",
            count: groups.upcoming.length,
          },
          {
            value: "ongoing",
            label: "Ongoing",
            count: groups.ongoing.length,
          },
          {
            value: "past",
            label: "Past",
            count: groups.past.length,
          },
          {
            value: "draft",
            label: "Draft",
            count: groups.draft.length,
          },
          {
            value: "cancelled",
            label: "Cancelled",
            count: groups.cancelled.length,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      {/* TABLE VIEW */}
      {view === "table" ? (
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          error={error}
          onRetry={refetch}
          searchKeys={["title", "city", "organizer", "location", "category"]}
          searchPlaceholder="Search events…"
          selectable
          onBulkDelete={handleBulkDelete}
          emptyTitle="No events found."
          emptyDescription="Create an event so it appears on the website and inside the app."
          emptyActionLabel="Add event"
          onEmptyAction={() => navigate("/events/new")}
          mobileCard={(event) => (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                {event.image ? (
                  <img
                    src={event.image}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-deep">
                    <CalendarDays size={18} />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-forest-900">{event.title}</p>

                    <StatusBadge status={event.status} />
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {event.category}
                  </p>
                </div>
              </div>

              <div className="grid gap-1 text-xs text-slate-500">
                <p>
                  <span className="font-medium text-slate-600">Date:</span>{" "}
                  {renderDateRange(event)}
                </p>

                <p>
                  <span className="font-medium text-slate-600">Time:</span>{" "}
                  {event.startTime || event.endTime
                    ? `${event.startTime || "—"} – ${event.endTime || "—"}`
                    : "—"}
                </p>

                <p className="flex items-center gap-1">
                  <MapPin size={12} />
                  {event.location || "—"}
                  {event.city ? `, ${event.city}` : ""}
                </p>
              </div>
            </div>
          )}
          rowActions={actions}
        />
      ) : (
        /* CALENDAR / CARD VIEW */
        <Card>
          <CardHeader
            title="Calendar overview"
            description="Events grouped by date"
            icon={CalendarDays}
          />

          {rows.length === 0 ? (
            <EmptyState
              title="No events in this view."
              actionLabel="Add event"
              onAction={() => navigate("/events/new")}
            />
          ) : (
            <CardBody className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((event) => {
                const id = getId(event);

                return (
                  <div
                    key={id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-emerald-deep/40 hover:shadow-sm"
                  >
                    {/* IMAGE */}
                    {event.image ? (
                      <img
                        src={event.image}
                        alt={event.title}
                        className="h-40 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-40 w-full items-center justify-center bg-emerald-50 text-emerald-deep">
                        <CalendarDays size={40} strokeWidth={1.5} />
                      </div>
                    )}

                    <div className="p-4">
                      <div className="flex items-start gap-3">
                        {/* DATE */}
                        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-emerald-50 text-emerald-deep">
                          {isValidDate(event.startDate) ? (
                            <>
                              <span className="text-lg font-bold leading-none">
                                {new Date(event.startDate).getDate()}
                              </span>

                              <span className="mt-1 text-[10px] uppercase">
                                {new Date(event.startDate).toLocaleString(
                                  "en",
                                  {
                                    month: "short",
                                  },
                                )}
                              </span>
                            </>
                          ) : (
                            <CalendarDays size={18} />
                          )}
                        </div>

                        {/* CONTENT */}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-medium text-forest-900">
                            {event.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {event.category}
                          </p>
                        </div>
                      </div>

                      {/* DETAILS */}
                      <div className="mt-4 space-y-2 text-xs text-slate-500">
                        <div className="flex items-start gap-2">
                          <CalendarDays size={14} className="mt-0.5 shrink-0" />

                          <div>
                            {renderDateRange(event)}

                            {(event.startTime || event.endTime) && (
                              <div className="mt-0.5">
                                {event.startTime || "—"} –{" "}
                                {event.endTime || "—"}
                              </div>
                            )}
                          </div>
                        </div>

                        {(event.location || event.city) && (
                          <div className="flex items-start gap-2">
                            <MapPin size={14} className="mt-0.5 shrink-0" />

                            <span>
                              {event.location || "—"}
                              {event.city ? `, ${event.city}` : ""}
                            </span>
                          </div>
                        )}

                        {event.organizer && (
                          <p>
                            <span className="font-medium text-slate-600">
                              Organizer:
                            </span>{" "}
                            {event.organizer}
                          </p>
                        )}
                      </div>

                      {/* FOOTER */}
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <StatusBadge status={event.status} />

                        {actions(event)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardBody>
          )}
        </Card>
      )}

      {/* CONFIRM DIALOG */}
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        message={confirm?.message}
        onConfirm={confirm?.onConfirm}
      />
    </>
  );
}

export default EventList;
