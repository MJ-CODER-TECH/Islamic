import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Search,
  Trash2,
} from "lucide-react";

import Button from "../common/Button";
import { EmptyState, ErrorState, LoadingState } from "../common/States";
import { cn } from "../../utils/cn";

/**
 * Reusable DataTable used by every CMS module.
 *
 * Supports:
 * - Local search
 * - Local sort
 * - Local pagination
 * - Server-side pagination
 * - Filters
 * - Column visibility
 * - Row actions
 * - Bulk selection
 * - Bulk delete
 * - Loading / empty / error states
 * - Mobile card layout
 *
 * MongoDB:
 *   row._id
 *
 * Mock/frontend:
 *   row.id
 */
export function DataTable({
  columns,
  rows = [],
  loading = false,
  error = null,
  onRetry,

  searchable = true,
  searchKeys,
  searchPlaceholder = "Search…",

  filters = null,

  rowActions,

  selectable = false,
  onBulkDelete,

  /*
   * ---------------------------------------------------------
   * PAGINATION
   * ---------------------------------------------------------
   *
   * Normal/local pagination:
   *   serverPagination = false
   *
   * Server pagination:
   *   serverPagination = true
   *   currentPage = backend page
   *   totalItems = backend total
   *   onPageChange = callback
   */
  pageSize = 10,
  serverPagination = false,
  currentPage: controlledPage = 1,
  totalItems = 0,
  onPageChange,

  emptyTitle = "No records found.",
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,

  mobileCard,

  getRowId = (row) => row?.id || row?._id,

  toolbarExtra,
}) {
  /*
   * ---------------------------------------------------------
   * LOCAL TABLE STATE
   * ---------------------------------------------------------
   */

  const [query, setQuery] = useState("");

  const [sort, setSort] = useState({
    key: null,
    dir: "asc",
  });

  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState([]);

  const [hidden, setHidden] = useState([]);

  const [colMenu, setColMenu] = useState(false);

  /*
   * ---------------------------------------------------------
   * VISIBLE COLUMNS
   * ---------------------------------------------------------
   */

  const visibleColumns = columns.filter(
    (column) => !hidden.includes(column.key),
  );

  /*
   * ---------------------------------------------------------
   * FILTER / SEARCH
   * ---------------------------------------------------------
   *
   * This remains local.
   *
   * For ActivityLogs we disable this DataTable search because
   * ActivityLogs has its own search field.
   */

  const filtered = useMemo(() => {
    if (!query.trim()) {
      return rows;
    }

    const keys = searchKeys || columns.map((column) => column.key);

    const q = query.trim().toLowerCase();

    return rows.filter((row) =>
      keys.some((key) =>
        String(row?.[key] ?? "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [rows, query, searchKeys, columns]);

  /*
   * ---------------------------------------------------------
   * SORT
   * ---------------------------------------------------------
   */

  const sorted = useMemo(() => {
    if (!sort.key) {
      return filtered;
    }

    const copy = [...filtered];

    copy.sort((a, b) => {
      const av = a?.[sort.key];
      const bv = b?.[sort.key];

      if (av === bv) {
        return 0;
      }

      if (av === null || av === undefined) {
        return 1;
      }

      if (bv === null || bv === undefined) {
        return -1;
      }

      const result =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));

      return sort.dir === "asc" ? result : -result;
    });

    return copy;
  }, [filtered, sort]);

  /*
   * ---------------------------------------------------------
   * PAGINATION
   * ---------------------------------------------------------
   *
   * LOCAL:
   *
   *   total = sorted.length
   *   rows are sliced locally
   *
   * SERVER:
   *
   *   total = totalItems
   *   rows already contain the current backend page
   *   therefore NO local slicing
   */

  const totalCount = serverPagination ? Number(totalItems || 0) : sorted.length;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const currentPage = serverPagination
    ? Math.min(Math.max(1, Number(controlledPage) || 1), totalPages)
    : Math.min(Math.max(1, page), totalPages);

  const paged = serverPagination
    ? sorted
    : sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  /*
   * ---------------------------------------------------------
   * SORT TOGGLE
   * ---------------------------------------------------------
   */

  const toggleSort = (key) => {
    setSort((prev) =>
      prev.key === key
        ? {
            key,
            dir: prev.dir === "asc" ? "desc" : "asc",
          }
        : {
            key,
            dir: "asc",
          },
    );
  };

  /*
   * ---------------------------------------------------------
   * SAFE ROW ID
   * ---------------------------------------------------------
   */

  const getSafeRowId = (row, index) => {
    const id = getRowId(row);

    if (id !== undefined && id !== null && String(id).trim() !== "") {
      return String(id);
    }

    return `datatable-row-${index}`;
  };

  /*
   * ---------------------------------------------------------
   * PAGE ROW IDS
   * ---------------------------------------------------------
   */

  const pageRowsWithIds = paged.map((row, index) => ({
    row,
    id: getSafeRowId(
      row,
      serverPagination ? index : (currentPage - 1) * pageSize + index,
    ),
  }));

  /*
   * ---------------------------------------------------------
   * SELECT ALL
   * ---------------------------------------------------------
   */

  const allSelected =
    pageRowsWithIds.length > 0 &&
    pageRowsWithIds.every(({ id }) => selected.includes(id));

  const toggleAll = () => {
    if (allSelected) {
      const pageIds = pageRowsWithIds.map(({ id }) => id);

      setSelected((prev) => prev.filter((id) => !pageIds.includes(id)));

      return;
    }

    const pageIds = pageRowsWithIds.map(({ id }) => id);

    setSelected((prev) => [...new Set([...prev, ...pageIds])]);
  };

  /*
   * ---------------------------------------------------------
   * SELECT ROW
   * ---------------------------------------------------------
   */

  const toggleRow = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  /*
   * ---------------------------------------------------------
   * PAGE CHANGE
   * ---------------------------------------------------------
   */

  const changePage = (nextPage) => {
    const safePage = Math.min(Math.max(1, Number(nextPage) || 1), totalPages);

    if (serverPagination) {
      onPageChange?.(safePage);
      return;
    }

    setPage(safePage);
  };

  /*
   * ---------------------------------------------------------
   * RENDER
   * ---------------------------------------------------------
   */

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.03]">
      {(searchable || filters || selectable || toolbarExtra) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            {searchable && (
              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />

                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);

                    if (!serverPagination) {
                      setPage(1);
                    }
                  }}
                  placeholder={searchPlaceholder}
                  aria-label="Search table"
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-deep focus:ring-2 focus:ring-emerald-deep/15"
                />
              </div>
            )}

            {filters}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toolbarExtra}

            {selectable && selected.length > 0 && onBulkDelete && (
              <Button
                size="sm"
                variant="outlineDanger"
                icon={Trash2}
                onClick={() => onBulkDelete(selected, () => setSelected([]))}
              >
                Delete ({selected.length})
              </Button>
            )}

            <div className="relative">
              <Button
                size="sm"
                variant="secondary"
                icon={Columns3}
                onClick={() => setColMenu((value) => !value)}
              >
                Columns
              </Button>

              {colMenu && (
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                  {columns.map((column) => (
                    <label
                      key={column.key}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        className="accent-[#05603a]"
                        checked={!hidden.includes(column.key)}
                        onChange={() =>
                          setHidden((prev) =>
                            prev.includes(column.key)
                              ? prev.filter((key) => key !== column.key)
                              : [...prev, column.key],
                          )
                        }
                      />

                      {column.header}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : sorted.length === 0 ? (
        <EmptyState
          title={query ? `No results for “${query}”.` : emptyTitle}
          description={
            query
              ? "Try a different search term or clear the filters."
              : emptyDescription
          }
          actionLabel={!query ? emptyActionLabel : undefined}
          onAction={!query ? onEmptyAction : undefined}
        />
      ) : (
        <>
          {/* =====================================================
              DESKTOP / TABLET
              ===================================================== */}

          <div className="scrollbar-thin hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-ivory/60">
                  {selectable && (
                    <th scope="col" className="w-10 px-3 py-2.5">
                      <input
                        type="checkbox"
                        className="accent-[#05603a]"
                        checked={allSelected}
                        onChange={toggleAll}
                        aria-label="Select all rows on this page"
                      />
                    </th>
                  )}

                  {visibleColumns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className="whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {column.sortable === false ? (
                        column.header
                      ) : (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 transition hover:text-emerald-deep"
                          onClick={() => toggleSort(column.key)}
                          aria-label={`Sort by ${column.header}`}
                        >
                          {column.header}

                          {sort.key === column.key ? (
                            sort.dir === "asc" ? (
                              <ArrowUp size={12} />
                            ) : (
                              <ArrowDown size={12} />
                            )
                          ) : (
                            <ArrowUpDown size={12} className="opacity-40" />
                          )}
                        </button>
                      )}
                    </th>
                  ))}

                  {rowActions && (
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              <tbody>
                {pageRowsWithIds.map(({ row, id }) => (
                  <tr
                    key={id}
                    className="border-b border-slate-50 transition last:border-0 hover:bg-emerald-50/40"
                  >
                    {selectable && (
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          className="accent-[#05603a]"
                          checked={selected.includes(id)}
                          onChange={() => toggleRow(id)}
                          aria-label="Select row"
                        />
                      </td>
                    )}

                    {visibleColumns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          "px-3 py-3 align-middle text-sm text-slate-700",
                          column.className,
                        )}
                      >
                        {column.render
                          ? column.render(row)
                          : String(row?.[column.key] ?? "—")}
                      </td>
                    ))}

                    {rowActions && (
                      <td className="px-3 py-3 text-right">
                        {rowActions(row)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* =====================================================
              MOBILE CARDS
              ===================================================== */}

          <div className="divide-y divide-slate-100 md:hidden">
            {pageRowsWithIds.map(({ row, id }) => (
              <div key={id} className="p-4">
                {mobileCard ? (
                  mobileCard(row)
                ) : (
                  <div className="space-y-1.5">
                    {visibleColumns.map((column) => (
                      <div
                        key={column.key}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          {column.header}
                        </span>

                        <span className="text-right text-slate-700">
                          {column.render
                            ? column.render(row)
                            : String(row?.[column.key] ?? "—")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {rowActions && (
                  <div className="mt-3 flex justify-end">{rowActions(row)}</div>
                )}
              </div>
            ))}
          </div>

          {/* =====================================================
              SINGLE PAGINATION
              ===================================================== */}

          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
            <p className="text-xs text-slate-500">
              Showing {totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0}–
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount}
            </p>

            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="secondary"
                icon={ChevronLeft}
                disabled={currentPage === 1 || loading}
                onClick={() => changePage(currentPage - 1)}
                aria-label="Previous page"
              >
                Prev
              </Button>

              <span className="min-w-[80px] px-2 text-center text-xs text-slate-600">
                Page {currentPage} / {totalPages}
              </span>

              <Button
                size="sm"
                variant="secondary"
                iconRight={ChevronRight}
                disabled={currentPage === totalPages || loading}
                onClick={() => changePage(currentPage + 1)}
                aria-label="Next page"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default DataTable;
