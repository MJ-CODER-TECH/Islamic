import { useEffect, useMemo, useState } from "react";
import { Calendar, RefreshCw, Search, X } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Badge from "../../components/common/Badge";
import { LoadingState } from "../../components/common/States";

import { activityLogService } from "../../services/userService";

import { formatDateTime } from "../../utils/format";

const ACTIONS = [
  "login",
  "login_failed",
  "logout",
  "token_refresh",
  "token_reuse_detected",
  "password_change",
  "password_reset_request",
  "password_reset",
  "create",
  "update",
  "delete",
  "publish",
  "unpublish",
  "archive",
  "status_change",
  "permission_change",
  "settings_change",
  "upload",
  "notification_send",
];

const MODULES = [
  "auth",
  "users",
  "quran",
  "content",
  "lectures",
  "news",
  "events",
  "media",
  "announcements",
  "centers",
  "website",
  "app",
  "notifications",
  "settings",
  "uploads",
];

const DEFAULT_PAGE_SIZE = 12;

/*
 * ---------------------------------------------------------
 * BACKEND RESPONSE
 * ---------------------------------------------------------
 *
 * {
 *   success: true,
 *   message: "Operation successful",
 *   data: [...],
 *   meta: {
 *     page: 1,
 *     limit: 12,
 *     total: 152,
 *     totalPages: 13
 *   }
 * }
 */

const unwrapListResponse = (response) => {
  if (Array.isArray(response?.data)) {
    return {
      items: response.data,
      meta: response.meta || {},
    };
  }

  if (Array.isArray(response)) {
    return {
      items: response,
      meta: {},
    };
  }

  if (Array.isArray(response?.items)) {
    return {
      items: response.items,
      meta: response.meta || {},
    };
  }

  return {
    items: [],
    meta: response?.meta || {},
  };
};

/*
 * ---------------------------------------------------------
 * ADMIN ID
 * ---------------------------------------------------------
 */

const getAdminId = (row) => {
  if (!row?.admin) {
    return "";
  }

  if (typeof row.admin === "string") {
    return row.admin;
  }

  return row.admin?._id || row.admin?.id || row.admin?.$oid || "";
};

/*
 * ---------------------------------------------------------
 * ADMIN NAME
 * ---------------------------------------------------------
 */

const getAdminName = (row) => {
  if (row?.admin && typeof row.admin === "object") {
    return (
      row.admin.name || row.admin.email || row.adminEmail || "Unknown admin"
    );
  }

  return row?.adminEmail || "Unknown admin";
};

/*
 * ---------------------------------------------------------
 * FORMAT ACTION
 * ---------------------------------------------------------
 */

const formatAction = (action) => {
  if (!action) {
    return "—";
  }

  return action
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

/*
 * ---------------------------------------------------------
 * FORMAT MODULE
 * ---------------------------------------------------------
 */

const formatModule = (module) => {
  if (!module) {
    return "—";
  }

  return module.charAt(0).toUpperCase() + module.slice(1);
};

/*
 * ---------------------------------------------------------
 * PAGINATION VALUE
 * ---------------------------------------------------------
 */

const getPaginationValue = (meta, key, fallback) => {
  const value = Number(meta?.[key]);

  return Number.isFinite(value) ? value : fallback;
};

/*
 * =========================================================
 * ACTIVITY LOGS
 * =========================================================
 */

export function ActivityLogs() {
  const [items, setItems] = useState([]);

  const [meta, setMeta] = useState({});

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  /*
   * ---------------------------------------------------------
   * LOCAL SEARCH
   * ---------------------------------------------------------
   *
   * Backend does not support ?search=
   *
   * So this searches the currently loaded page only.
   */

  const [search, setSearch] = useState("");

  /*
   * ---------------------------------------------------------
   * SERVER FILTERS
   * ---------------------------------------------------------
   */

  const [admin, setAdmin] = useState("");

  const [module, setModule] = useState("");

  const [action, setAction] = useState("");

  const [resourceId, setResourceId] = useState("");

  const [from, setFrom] = useState("");

  const [to, setTo] = useState("");

  /*
   * ---------------------------------------------------------
   * SERVER PAGINATION
   * ---------------------------------------------------------
   */

  const [page, setPage] = useState(1);

  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);

  /*
   * =========================================================
   * LOAD LOGS
   * =========================================================
   */

  const loadLogs = async ({ targetPage = page, targetLimit = limit } = {}) => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page: targetPage,
        limit: targetLimit,
      };

      /*
       * Backend-supported filters
       */

      if (admin) {
        params.admin = admin;
      }

      if (module) {
        params.module = module;
      }

      if (action) {
        params.action = action;
      }

      if (resourceId.trim()) {
        params.resourceId = resourceId.trim();
      }

      if (from) {
        params.from = from;
      }

      if (to) {
        params.to = to;
      }

      /*
       * IMPORTANT:
       *
       * activityLogService.list()
       * expects params directly.
       *
       * Correct:
       *
       * list(params)
       *
       * Wrong:
       *
       * list({ params })
       */

      const response = await activityLogService.list(params);

      const result = unwrapListResponse(response);

      setItems(result.items);

      setMeta(result.meta);
    } catch (err) {
      setItems([]);

      setMeta({});

      setError(err?.message || "Unable to load activity logs.");
    } finally {
      setLoading(false);
    }
  };

  /*
   * =========================================================
   * LOAD WHEN PAGE / SERVER FILTER CHANGES
   * =========================================================
   */

  useEffect(() => {
    loadLogs({
      targetPage: page,
      targetLimit: limit,
    });

    // Intentionally controlled by these states.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, admin, module, action, from, to]);

  /*
   * =========================================================
   * ADMIN OPTIONS
   * =========================================================
   */

  const admins = useMemo(() => {
    const map = new Map();

    items.forEach((row) => {
      const id = getAdminId(row);

      const label = getAdminName(row);

      if (id) {
        map.set(id, label);
      }
    });

    return Array.from(map.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [items]);

  /*
   * =========================================================
   * LOCAL SEARCH
   * =========================================================
   */

  const displayedItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return items;
    }

    return items.filter((row) => {
      const values = [
        getAdminName(row),
        row?.adminEmail,
        row?.action,
        row?.module,
        row?.resourceId,
        row?.description,
        row?.ipAddress,
      ];

      return values.some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      );
    });
  }, [items, search]);

  /*
   * =========================================================
   * SERVER PAGINATION META
   * =========================================================
   */

  const currentPage = getPaginationValue(meta, "page", page);

  const pageSize = getPaginationValue(meta, "limit", limit);

  const total = getPaginationValue(meta, "total", items.length);

  const totalPages = Math.max(
    1,
    getPaginationValue(meta, "totalPages", Math.ceil(total / pageSize)),
  );

  /*
   * =========================================================
   * FILTER STATE
   * =========================================================
   */

  const hasFilters = Boolean(
    admin || module || action || resourceId || from || to || search,
  );

  /*
   * =========================================================
   * CLEAR FILTERS
   * =========================================================
   */

  const clearFilters = () => {
    setSearch("");
    setAdmin("");
    setModule("");
    setAction("");
    setResourceId("");
    setFrom("");
    setTo("");

    /*
     * Reset backend pagination
     */

    setPage(1);
  };

  /*
   * =========================================================
   * FILTER HANDLERS
   * =========================================================
   */

  const handleAdminChange = (value) => {
    setAdmin(value);
    setPage(1);
  };

  const handleModuleChange = (value) => {
    setModule(value);
    setPage(1);
  };

  const handleActionChange = (value) => {
    setAction(value);
    setPage(1);
  };

  const handleResourceIdChange = (value) => {
    setResourceId(value);
    setPage(1);
  };

  const handleFromChange = (value) => {
    setFrom(value);
    setPage(1);
  };

  const handleToChange = (value) => {
    setTo(value);
    setPage(1);
  };

  /*
   * =========================================================
   * TABLE COLUMNS
   * =========================================================
   */

  const columns = [
    {
      key: "adminEmail",
      header: "Admin",

      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-forest-900">
            {getAdminName(row)}
          </p>

          {row.adminEmail && (
            <p className="truncate text-xs text-slate-500">{row.adminEmail}</p>
          )}
        </div>
      ),
    },

    {
      key: "action",
      header: "Action",

      render: (row) => <Badge tone="green">{formatAction(row.action)}</Badge>,
    },

    {
      key: "module",
      header: "Module",

      render: (row) => (
        <span className="text-sm text-slate-700">
          {formatModule(row.module)}
        </span>
      ),
    },

    {
      key: "description",
      header: "Description",

      render: (row) => (
        <span className="block max-w-sm text-sm text-slate-700">
          {row.description || "—"}
        </span>
      ),
    },

    {
      key: "resourceId",
      header: "Resource",

      render: (row) => (
        <span className="font-mono text-xs text-slate-500">
          {row.resourceId || "—"}
        </span>
      ),
    },

    {
      key: "timestamp",
      header: "Timestamp",

      render: (row) => (row.timestamp ? formatDateTime(row.timestamp) : "—"),
    },

    {
      key: "ipAddress",
      header: "IP address",

      render: (row) => (
        <span className="font-mono text-xs text-slate-600">
          {row.ipAddress || "—"}
        </span>
      ),
    },
  ];

  /*
   * =========================================================
   * INITIAL LOADING
   * =========================================================
   */

  if (loading && items.length === 0) {
    return (
      <>
        <PageHeader
          title="Activity Logs"
          description="Audit trail of administrator actions performed in the CMS."
        />

        <LoadingState label="Loading activity logs…" />
      </>
    );
  }

  /*
   * =========================================================
   * UI
   * =========================================================
   */

  return (
    <>
      <PageHeader
        title="Activity Logs"
        description="Audit trail of administrator actions performed in the CMS."
        actions={
          <button
            type="button"
            onClick={() => loadLogs()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        }
      />

      <div className="space-y-4">
        {/* =====================================================
            FILTERS
            ====================================================== */}

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-forest-900">Filters</h2>

              <p className="text-xs text-slate-500">
                Server filters use the audit-log API. Search filters the
                currently loaded records.
              </p>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-forest-900"
              >
                <X size={14} />
                Clear
              </button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {/* Search */}

            <label className="relative block">
              <span className="sr-only">Search loaded logs</span>

              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search loaded logs…"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            {/* Admin */}

            <select
              aria-label="Filter by admin"
              value={admin}
              onChange={(event) => handleAdminChange(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">All admins</option>

              {admins.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            {/* Module */}

            <select
              aria-label="Filter by module"
              value={module}
              onChange={(event) => handleModuleChange(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">All modules</option>

              {MODULES.map((item) => (
                <option key={item} value={item}>
                  {formatModule(item)}
                </option>
              ))}
            </select>

            {/* Action */}

            <select
              aria-label="Filter by action"
              value={action}
              onChange={(event) => handleActionChange(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">All actions</option>

              {ACTIONS.map((item) => (
                <option key={item} value={item}>
                  {formatAction(item)}
                </option>
              ))}
            </select>

            {/* Resource ID */}

            <input
              value={resourceId}
              onChange={(event) => handleResourceIdChange(event.target.value)}
              placeholder="Resource ID"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />

            {/* From */}

            <label className="relative block">
              <span className="sr-only">From date</span>

              <Calendar
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="date"
                value={from}
                onChange={(event) => handleFromChange(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            {/* To */}

            <label className="relative block">
              <span className="sr-only">To date</span>

              <Calendar
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="date"
                value={to}
                onChange={(event) => handleToChange(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
          </div>
        </div>

        {/* =====================================================
            API ERROR
            ====================================================== */}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Unable to load activity logs
            </p>

            <p className="mt-1 text-sm text-red-700">{error}</p>

            <button
              type="button"
              onClick={() => loadLogs()}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        {/* =====================================================
            TABLE
            ====================================================== */}

        <DataTable
          columns={columns}
          rows={displayedItems}
          loading={loading}
          error={null}
          /*
           * IMPORTANT:
           *
           * ActivityLogs already has its own search field.
           *
           * Therefore DataTable's search is disabled.
           */
          searchable={false}
          searchKeys={[]}
          searchPlaceholder="Search logs…"
          /*
           * IMPORTANT:
           *
           * This enables SERVER pagination.
           *
           * DataTable will NOT slice rows locally.
           *
           * Backend already gives us page 1/page 2/etc.
           */
          serverPagination
          currentPage={currentPage}
          totalItems={total}
          pageSize={pageSize}
          /*
           * When user clicks Next/Prev,
           * update ActivityLogs page state.
           *
           * useEffect() above then calls:
           *
           * GET /admin/activity-logs?page=2&limit=12
           */
          onPageChange={(nextPage) => {
            setPage(nextPage);
          }}
          emptyTitle={
            hasFilters ? "No matching activity." : "No activity recorded."
          }
          emptyDescription={
            hasFilters
              ? "Try changing or clearing the selected filters."
              : "Administrator actions will appear here once audit entries are created."
          }
          mobileCard={(row) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-forest-900">
                    {getAdminName(row)}
                  </p>

                  {row.adminEmail && (
                    <p className="truncate text-xs text-slate-500">
                      {row.adminEmail}
                    </p>
                  )}
                </div>

                <Badge tone="green">{formatAction(row.action)}</Badge>
              </div>

              <p className="text-sm text-slate-700">{row.description || "—"}</p>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                <span>
                  Module:{" "}
                  <strong className="font-medium text-slate-700">
                    {formatModule(row.module)}
                  </strong>
                </span>

                <span>
                  Time:{" "}
                  <strong className="font-medium text-slate-700">
                    {row.timestamp ? formatDateTime(row.timestamp) : "—"}
                  </strong>
                </span>

                <span>
                  IP:{" "}
                  <strong className="font-mono font-medium text-slate-700">
                    {row.ipAddress || "—"}
                  </strong>
                </span>

                <span>
                  Resource:{" "}
                  <strong className="font-mono font-medium text-slate-700">
                    {row.resourceId || "—"}
                  </strong>
                </span>
              </div>
            </div>
          )}
        />
      </div>
    </>
  );
}

export default ActivityLogs;
