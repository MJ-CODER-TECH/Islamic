
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

import {
  BookOpen,
  BookMarked,
  Mic2,
  CalendarDays,
  Newspaper,
  Images,
  Building2,
  Download,
  UserCog,
  Plus,
  ArrowRight,
  Activity,
  Globe,
  Smartphone,
  Megaphone,
  ExternalLink,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import StatCard from "../../components/common/StatCard";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";

import {
  BarChart,
  DonutChart,
  LineChart,
} from "../../components/common/Charts";

import { PlaceholderNotice } from "../../components/common/States";

import { downloadsSeries } from "../../data/mockData";

import dashboardService from "../../services/dashboardService";
import { get } from "../../services/api";
import { relativeTime } from "../../utils/format";

const QUICK_ACTIONS = [
  {
    label: "Add News",
    to: "/news/new",
    icon: Newspaper,
  },
  {
    label: "Add Event",
    to: "/events/new",
    icon: CalendarDays,
  },
  {
    label: "Add Lecture",
    to: "/lectures/new",
    icon: Mic2,
  },
  {
    label: "Add Media",
    to: "/media",
    icon: Images,
  },
  {
    label: "Add Islamic Content",
    to: "/content/new",
    icon: BookMarked,
  },
  {
    label: "Manage Quran",
    to: "/quran",
    icon: BookOpen,
  },
  {
    label: "Add Center",
    to: "/organization/centers",
    icon: Building2,
  },
];

export function Dashboard() {
  const navigate = useNavigate();

  const [statsData, setStatsData] = useState(null);
  const [activityData, setActivityData] = useState([]);

  const [contentOverTimeData, setContentOverTimeData] = useState([]);
  const [contentOverTimeLoading, setContentOverTimeLoading] = useState(true);
  const [contentOverTimeError, setContentOverTimeError] = useState("");

  const [advertisements, setAdvertisements] = useState([]);
  const [advertisementsLoading, setAdvertisementsLoading] = useState(true);
  const [advertisementsError, setAdvertisementsError] = useState("");

  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);

  const [error, setError] = useState("");
  const [activityError, setActivityError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [statsRes, logsRes, contentOverTimeRes] =
          await Promise.all([
            dashboardService.getStats(),
            dashboardService.getRecentLogs(),
            dashboardService.getContentOverTime("30d"),
          ]);

        if (!active) return;

        setStatsData(statsRes?.data ?? null);

        setActivityData(
          Array.isArray(logsRes?.data)
            ? logsRes.data
            : [],
        );

        setContentOverTimeData(
          Array.isArray(contentOverTimeRes?.data)
            ? contentOverTimeRes.data
            : [],
        );
      } catch (err) {
        if (!active) return;

        setError(
          err?.message ||
            "Failed to load dashboard data.",
        );

        setActivityError(
          err?.message ||
            "Failed to load recent activity.",
        );

        setContentOverTimeError(
          err?.message ||
            "Failed to load content analytics.",
        );
      } finally {
        if (active) {
          setLoading(false);
          setActivityLoading(false);
          setContentOverTimeLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  // =========================================================
  // LOAD HOMEPAGE ADVERTISEMENTS
  //
  // GET /api/v1/admin/website/homepage
  //
  // Backend response:
  //
  // response.data.data.advertisements
  // =========================================================

  useEffect(() => {
    let active = true;

    const loadAdvertisements = async () => {
      try {
        setAdvertisementsLoading(true);
        setAdvertisementsError("");

        const response = await get(
          "/admin/website/homepage",
        );

        if (!active) return;

        const homepage = response?.data ?? null;

        const ads = Array.isArray(
          homepage?.data?.advertisements,
        )
          ? homepage.data.advertisements
          : [];

        const sortedAds = [...ads].sort(
          (a, b) =>
            Number(a?.order ?? 0) -
            Number(b?.order ?? 0),
        );

        setAdvertisements(sortedAds);
      } catch (err) {
        if (!active) return;

        setAdvertisements([]);
        setAdvertisementsError(
          err?.message ||
            "Failed to load advertisements.",
        );
      } finally {
        if (active) {
          setAdvertisementsLoading(false);
        }
      }
    };

    loadAdvertisements();

    return () => {
      active = false;
    };
  }, []);

  // =========================================================
  // ADVERTISEMENT COUNTS
  // =========================================================

  const advertisementTotal =
    advertisements.length;

  const advertisementEnabled =
    advertisements.filter(
      (advertisement) =>
        advertisement?.enabled !== false,
    ).length;

  const advertisementDisabled =
    advertisements.filter(
      (advertisement) =>
        advertisement?.enabled === false,
    ).length;

  // =========================================================
  // KEY METRICS
  // =========================================================

  const stats = [
    {
      label: "Quran Surahs",
      value: statsData?.surahs ?? 0,
      icon: BookOpen,
      to: "/quran/surahs",
    },
    {
      label: "Islamic Content",
      value: statsData?.content?.total ?? 0,
      icon: BookMarked,
      to: "/content",
    },
    {
      label: "Lectures",
      value: statsData?.lectures?.total ?? 0,
      icon: Mic2,
      to: "/lectures",
    },
    {
      label: "Events",
      value: statsData?.events?.total ?? 0,
      icon: CalendarDays,
      to: "/events",
    },
    {
      label: "News Articles",
      value: statsData?.news?.total ?? 0,
      icon: Newspaper,
      to: "/news",
    },
    {
      label: "Media Items",
      value: statsData?.media?.total ?? 0,
      icon: Images,
      to: "/media",
    },
    {
      label: "Centers",
      value: statsData?.centers ?? 0,
      icon: Building2,
      to: "/organization/centers",
    },
    {
      label: "App Downloads",
      value: "—",
      icon: Download,
      tone: "gold",
      hint: "Analytics placeholder",
      to: "/app/downloads",
    },
    {
      label: "Admin Users",
      value: statsData?.admins ?? 0,
      icon: UserCog,
      tone: "slate",
      to: "/users",
    },
    {
      label: "Advertisements",
      value: advertisementTotal,
      icon: Megaphone,
      tone: "gold",
      hint: `${advertisementEnabled} enabled`,
      to: "/website/homepage",
    },
  ];

  // =========================================================
  // CONTENT DISTRIBUTION
  // =========================================================

  const contentDistributionData = [
    {
      label: "Islamic Content",
      value: statsData?.content?.total ?? 0,
      color: "#05603a",
    },
    {
      label: "Lectures",
      value: statsData?.lectures?.total ?? 0,
      color: "#0f9b64",
    },
    {
      label: "News",
      value: statsData?.news?.total ?? 0,
      color: "#c49a4a",
    },
    {
      label: "Events",
      value: statsData?.events?.total ?? 0,
      color: "#64748b",
    },
    {
      label: "Media",
      value: statsData?.media?.total ?? 0,
      color: "#7c3aed",
    },
    {
      label: "Announcements",
      value: statsData?.announcements?.total ?? 0,
      color: "#dc6b4a",
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Overview of all content managed from this panel and distributed to the website and mobile application."
        actions={
          <>
            <Button
              variant="secondary"
              as={Link}
              to="/activity-logs"
              icon={Activity}
            >
              Activity logs
            </Button>

            <Button
              as={Link}
              to="/content/new"
              icon={Plus}
            >
              New content
            </Button>
          </>
        }
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-deep">
              <Globe size={12} />
              Website connected via API
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#efe1c4] bg-gold-50 px-2.5 py-1 text-[11px] font-medium text-gold">
              <Smartphone size={12} />
              Mobile app connected via API
            </span>
          </>
        }
      />

      {/* =====================================================
          DASHBOARD LOADING
      ====================================================== */}

      {loading && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Loading dashboard data...
        </div>
      )}

      {/* =====================================================
          DASHBOARD ERROR
      ====================================================== */}

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* =====================================================
          KEY METRICS
      ====================================================== */}

      <section
        aria-label="Key metrics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
      >
        {stats.map((s) => (
          <StatCard
            key={s.label}
            {...s}
            onClick={() => navigate(s.to)}
          />
        ))}
      </section>

      {/* =====================================================
          ADVERTISEMENTS OVERVIEW
      ====================================================== */}

      <Card className="mt-5">
        <CardHeader
          title="Advertisements Overview"
          description="Homepage promotional advertisements currently configured in the Website CMS."
          icon={Megaphone}
          actions={
            <Button
              size="sm"
              variant="secondary"
              as={Link}
              to="/website/homepage"
              icon={ExternalLink}
            >
              Manage advertisements
            </Button>
          }
        />

        <CardBody>
          {advertisementsLoading ? (
            <div className="flex min-h-32 items-center justify-center text-sm text-slate-500">
              Loading advertisements...
            </div>
          ) : advertisementsError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {advertisementsError}
            </div>
          ) : advertisements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <Megaphone
                size={28}
                className="mx-auto text-slate-400"
              />

              <p className="mt-3 text-sm font-semibold text-slate-700">
                No advertisements configured
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Add advertisements from the Homepage
                Website CMS.
              </p>

              <Button
                className="mt-4"
                size="sm"
                variant="secondary"
                as={Link}
                to="/website/homepage"
              >
                Add advertisement
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Summary */}

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total
                  </p>

                  <p className="mt-1 text-2xl font-bold text-forest-900">
                    {advertisementTotal}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                  <p className="text-xs font-medium text-emerald-700">
                    Enabled
                  </p>

                  <p className="mt-1 text-2xl font-bold text-emerald-800">
                    {advertisementEnabled}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Disabled
                  </p>

                  <p className="mt-1 text-2xl font-bold text-slate-700">
                    {advertisementDisabled}
                  </p>
                </div>
              </div>

              {/* Advertisement list */}

              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                {advertisements
                  .slice(0, 5)
                  .map((advertisement, index) => {
                    const enabled =
                      advertisement?.enabled !== false;

                    return (
                      <div
                        key={`${advertisement?.title || "advertisement"}-${index}`}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        {/* Image */}

                        {advertisement?.image ? (
                          <img
                            src={advertisement.image}
                            alt={
                              advertisement?.title ||
                              `Advertisement ${index + 1}`
                            }
                            className="h-16 w-28 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50">
                            <Megaphone
                              size={20}
                              className="text-slate-400"
                            />
                          </div>
                        )}

                        {/* Content */}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-forest-900">
                              {advertisement?.title ||
                                `Advertisement ${index + 1}`}
                            </p>

                            <span
                              className={
                                enabled
                                  ? "inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700"
                                  : "inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500"
                              }
                            >
                              {enabled
                                ? "Enabled"
                                : "Disabled"}
                            </span>
                          </div>

                          <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                            {advertisement?.subtitle ||
                              advertisement?.details ||
                              "No advertisement description available."}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-400">
                            Display order:{" "}
                            {advertisement?.order ??
                              index + 1}
                          </p>
                        </div>

                        {/* Manage */}

                        <Button
                          size="sm"
                          variant="secondary"
                          as={Link}
                          to="/website/homepage"
                        >
                          Manage
                        </Button>
                      </div>
                    );
                  })}
              </div>

              {/* More than five */}

              {advertisements.length > 5 && (
                <div className="flex justify-center pt-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    as={Link}
                    to="/website/homepage"
                  >
                    View all {advertisements.length}{" "}
                    advertisements
                    <ArrowRight
                      size={14}
                      className="ml-1"
                    />
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* =====================================================
          MAIN DASHBOARD GRID
      ====================================================== */}

      <div className="mt-5 grid gap-4 xl:grid-cols-3">

        {/* Content Created Over Time */}

        <Card className="xl:col-span-2">
          <CardHeader
            title="Content created over time"
            description="Records created across all CMS modules"
            icon={Activity}
          />

          <CardBody>
            {contentOverTimeLoading ? (
              <div className="flex h-44 items-center justify-center text-sm text-slate-500">
                Loading content analytics...
              </div>
            ) : contentOverTimeError ? (
              <div className="flex h-44 items-center justify-center text-sm text-red-600">
                Failed to load content analytics.
              </div>
            ) : contentOverTimeData.length === 0 ? (
              <div className="flex h-44 items-center justify-center text-sm text-slate-500">
                No content creation data available yet.
              </div>
            ) : (
              <LineChart
                data={contentOverTimeData}
              />
            )}
          </CardBody>
        </Card>

        {/* Content Distribution */}

        <Card>
          <CardHeader
            title="Content distribution"
            description="Items per module"
            icon={Images}
          />

          <CardBody>
            <DonutChart
              data={contentDistributionData}
            />
          </CardBody>
        </Card>

        {/* App Downloads */}

        <Card>
          <CardHeader
            title="App downloads"
            description="Play Store + App Store"
            icon={Download}
          />

          <CardBody>
            <BarChart
              data={downloadsSeries}
              color="#b48a42"
            />

            <PlaceholderNotice className="mt-3">
              Requires store analytics integration on
              the backend.
            </PlaceholderNotice>
          </CardBody>
        </Card>

        {/* Website Visits */}

        <Card>
          <CardHeader
            title="Website visits"
            description="Traffic overview"
            icon={Globe}
          />

          <CardBody>
            <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-ivory/60 text-center">
              <p className="max-w-[16rem] px-4 text-xs text-slate-500">
                Website analytics placeholder. Wire an
                analytics provider through the backend (
                <code>GET /analytics/website</code>) to
                display real traffic here.
              </p>
            </div>
          </CardBody>
        </Card>

        {/* Quick Actions */}

        <Card>
          <CardHeader
            title="Quick actions"
            description="Create content in one click"
          />

          <CardBody className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
            {QUICK_ACTIONS.map(
              ({ label, to, icon: Icon }) => (
                <Link
                  key={label}
                  to={to}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-forest-900 transition hover:border-emerald-deep/40 hover:bg-emerald-50"
                >
                  <Icon
                    size={16}
                    className="text-emerald-deep"
                    aria-hidden="true"
                  />

                  {label}

                  <ArrowRight
                    size={14}
                    className="ml-auto text-slate-300"
                    aria-hidden="true"
                  />
                </Link>
              ),
            )}
          </CardBody>
        </Card>
      </div>

      {/* =====================================================
          RECENT ACTIVITY
      ====================================================== */}

      <Card className="mt-4">
        <CardHeader
          title="Recent activity"
          description="Latest administrator actions across all modules"
          actions={
            <Button
              size="sm"
              variant="secondary"
              as={Link}
              to="/activity-logs"
            >
              View all
            </Button>
          }
        />

        {activityLoading ? (
          <div className="p-5 text-sm text-slate-500">
            Loading recent activity...
          </div>
        ) : activityError ? (
          <div className="p-5 text-sm text-red-600">
            Failed to load recent activity.
          </div>
        ) : activityData.length === 0 ? (
          <div className="p-5 text-sm text-slate-500">
            No administrator activity recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {activityData
              .slice(0, 6)
              .map((log, index) => (
                <li
                  key={
                    log?._id ||
                    log?.id ||
                    `${log?.timestamp}-${index}`
                  }
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-forest-900">
                      {log?.description ||
                        `${log?.action || "Action"} ${
                          log?.module
                            ? `on ${log.module}`
                            : ""
                        }`}
                    </p>

                    <p className="text-xs text-slate-500">
                      {log?.admin?.name ||
                        log?.admin?.email ||
                        log?.adminEmail ||
                        "Administrator"}
                      {" · "}
                      {log?.module || "System"}
                      {" · "}
                      {log?.timestamp
                        ? relativeTime(log.timestamp)
                        : "Unknown time"}
                    </p>
                  </div>

                  <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                    {log?.action || "Activity"}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default Dashboard;
