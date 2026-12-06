"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  Chip,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  ErrorState,
  IconButton,
  Input,
  SearchInput,
  Select,
  Skeleton,
  cn,
} from "@proximart/ui";
import { ArrowDown, ArrowUp, Columns3, Download, Keyboard, Save, Trash2, X } from "lucide-react";
import type { AdminListParams, AdminPage, SavedView } from "@proximart/shared";
import { usePermissions } from "@/features/admin/queries";

/* --------------------------------------------------------------- types */

export type AdminColumn<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Plain text for CSV. Columns without one are left out of the export. */
  csv?: (row: T) => string;
  sortable?: boolean;
  align?: "left" | "right";
  defaultHidden?: boolean;
  /** Hidden from the mobile card view. */
  hideOnCard?: boolean;
  className?: string;
};

export type AdminTableFilter = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
};

type QueryState<T> = {
  data?: AdminPage<T>;
  isPending: boolean;
  isError: boolean;
  isFetching?: boolean;
  refetch: () => void;
};

export type AdminDataTableProps<T> = {
  /** Namespaces saved views, column choices and keyboard state. */
  viewKey: string;
  columns: AdminColumn<T>[];
  /** Query params live with the page, so its data hook can read them. */
  params: AdminListParams;
  onParamsChange: (params: AdminListParams) => void;
  query: QueryState<T>;
  searchPlaceholder: string;
  filters?: AdminTableFilter[];
  onRowClick: (row: T) => void;
  emptyTitle: string;
  emptyBody: string;
  exportFilename?: string;
  /** Shown above the table when rows are selected. */
  renderBulkActions?: (rows: T[], clear: () => void) => ReactNode;
  rowActions?: (row: T) => ReactNode;
};

const PAGE_SIZES = [
  { value: "25", label: "25 rows" },
  { value: "50", label: "50 rows" },
  { value: "100", label: "100 rows" },
];

const viewsKey = (key: string) => `proximart.admin.views.${key}`;
const columnsKey = (key: string) => `proximart.admin.columns.${key}`;

const noopSubscribe = () => () => undefined;

/** Server renders the skeleton; the real table only mounts in the browser. */
function useMounted() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

function readSavedViews(key: string): SavedView[] {
  try {
    const raw = window.localStorage.getItem(viewsKey(key));
    return raw ? (JSON.parse(raw) as SavedView[]) : [];
  } catch {
    return [];
  }
}

function readColumnChoice(key: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(columnsKey(key));
    return raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

function downloadCsv<T>(filename: string, rows: T[], columns: AdminColumn<T>[]) {
  const exportable = columns.filter((column) => column.csv);
  if (exportable.length === 0) return;
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const lines = [
    exportable.map((column) => escape(column.header)).join(","),
    ...rows.map((row) => exportable.map((column) => escape(column.csv?.(row) ?? "")).join(",")),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Page-level params, seeded from the URL.
 *
 * A filtered console view is a bookmark: `/admin/payments?status=failed&q=PSK`
 * opens the same list after a reload or on a colleague's machine.
 */
export function useAdminTableParams(initial: AdminListParams = {}): [AdminListParams, (next: AdminListParams) => void] {
  const searchParams = useSearchParams();
  const [params, setParams] = useState<AdminListParams>(() => {
    const filters: Record<string, string> = {};
    for (const [key, value] of Object.entries(initial.filters ?? {})) {
      if (value) filters[key] = value;
    }
    searchParams.forEach((value, key) => {
      if (!["q", "sort", "dir", "limit"].includes(key) && value) filters[key] = value;
    });
    return {
      ...initial,
      query: searchParams.get("q") ?? initial.query ?? "",
      sort: searchParams.get("sort") ?? initial.sort,
      direction: (searchParams.get("dir") as "asc" | "desc" | null) ?? initial.direction,
      filters: Object.keys(filters).length > 0 ? filters : initial.filters,
      limit: initial.limit ?? 25,
    };
  });
  return [params, setParams];
}

/* --------------------------------------------------------------- table */

function TableSkeleton({ rows = 8, cards = 4 }: { rows?: number; cards?: number }) {
  return (
    <div className="flex-1 p-0">
      <div className="hidden md:block">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex h-[var(--admin-row-height)] items-center gap-3 border-b border-line px-3">
            <Skeleton className="size-4 rounded-sm" />
            <Skeleton className="h-3.5 w-1/5" />
            <Skeleton className="h-3.5 w-1/6" />
            <Skeleton className="h-3.5 w-1/4" />
            <Skeleton className="ml-auto h-3.5 w-16" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 p-3 md:hidden">
        {Array.from({ length: cards }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

function InnerTable<T extends { id: string }>({
  viewKey,
  columns,
  params,
  onParamsChange,
  query,
  searchPlaceholder,
  filters = [],
  onRowClick,
  emptyTitle,
  emptyBody,
  exportFilename,
  renderBulkActions,
  rowActions,
}: AdminDataTableProps<T>) {
  const { allows, role } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const canExport = allows("export.csv");

  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [pageIndex, setPageIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeRow, setActiveRow] = useState(0);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [viewName, setViewName] = useState("");
  const [savedViews, setSavedViews] = useState<SavedView[]>(() => readSavedViews(viewKey));
  const [hiddenColumns, setHiddenColumns] = useState<string[]>(() => {
    const stored = readColumnChoice(viewKey);
    return stored ?? columns.filter((column) => column.defaultHidden).map((column) => column.key);
  });
  const searchRef = useRef<HTMLInputElement | null>(null);

  const visibleColumns = columns.filter((column) => !hiddenColumns.includes(column.key));
  const rows = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const nextCursor = query.data?.next_cursor ?? null;
  const from = total === 0 ? 0 : pageIndex * (params.limit ?? 25) + 1;
  const to = Math.min(total, from + rows.length - 1);

  const commitParams = useCallback(
    (next: Partial<AdminListParams>, resetPage = true) => {
      onParamsChange({ ...params, ...next, ...(resetPage ? { cursor: null } : {}) });
      if (resetPage) {
        setCursors([null]);
        setPageIndex(0);
        setSelected([]);
      }
    },
    [onParamsChange, params],
  );

  /** Filters live in the URL so any view can be pasted into a ticket. */
  useEffect(() => {
    const next = new URLSearchParams();
    if (params.query) next.set("q", params.query);
    if (params.sort) next.set("sort", params.sort);
    if (params.direction) next.set("dir", params.direction);
    for (const [key, value] of Object.entries(params.filters ?? {})) {
      if (value) next.set(key, value);
    }
    const queryString = next.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (queryString !== current) {
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    }
  }, [params, pathname, router]);

  const activeFilters = Object.entries(params.filters ?? {}).filter(([, value]) => value);

  const sortBy = (key: string) => {
    const direction = params.sort === key && params.direction === "desc" ? "asc" : "desc";
    commitParams({ sort: key, direction });
  };

  const toggleColumn = (key: string) => {
    setHiddenColumns((current) => {
      const next = current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key];
      window.localStorage.setItem(columnsKey(viewKey), JSON.stringify(next));
      return next;
    });
  };

  const saveView = () => {
    const view: SavedView = {
      id: `view-${Date.now()}`,
      name: viewName.trim(),
      owner_role: role,
      params: {
        query: params.query,
        sort: params.sort,
        direction: params.direction,
        filters: params.filters,
        city: params.city,
        limit: params.limit,
      },
    };
    const next = [...savedViews, view];
    setSavedViews(next);
    window.localStorage.setItem(viewsKey(viewKey), JSON.stringify(next));
    setSaveOpen(false);
    setViewName("");
  };

  const removeView = (id: string) => {
    const next = savedViews.filter((view) => view.id !== id);
    setSavedViews(next);
    window.localStorage.setItem(viewsKey(viewKey), JSON.stringify(next));
  };

  const applyView = (view: SavedView) => {
    onParamsChange({ ...view.params, limit: view.params.limit ?? 25 });
    setCursors([null]);
    setPageIndex(0);
    setSelected([]);
    setViewsOpen(false);
  };

  const clearAll = () => {
    onParamsChange({ limit: params.limit, query: "", filters: {} });
    setCursors([null]);
    setPageIndex(0);
  };

  const allSelected = rows.length > 0 && rows.every((row) => selected.includes(row.id));
  const selectedRows = rows.filter((row) => selected.includes(row.id));

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if (event.key === "j") {
      event.preventDefault();
      setActiveRow((index) => Math.min(index + 1, rows.length - 1));
    }
    if (event.key === "k") {
      event.preventDefault();
      setActiveRow((index) => Math.max(index - 1, 0));
    }
    if (event.key === "Enter" && rows[activeRow]) {
      event.preventDefault();
      onRowClick(rows[activeRow]);
    }
    if (event.key === "/") {
      event.preventDefault();
      searchRef.current?.focus();
    }
  };

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-2.5 py-2">
        <SearchInput
          ref={searchRef}
          size="sm"
          value={params.query ?? ""}
          onChange={(value) => commitParams({ query: value })}
          placeholder={searchPlaceholder}
          label="Search this list"
          hideLabel
          shortcutHint="/"
          className="w-full sm:w-64"
        />

        {filters.map((filter) => (
          <div key={filter.key} className="w-[132px]">
            <label htmlFor={`filter-${viewKey}-${filter.key}`} className="sr-only">
              {filter.label}
            </label>
            <Select
              id={`filter-${viewKey}-${filter.key}`}
              size="sm"
              options={[{ value: "", label: `All ${filter.label.toLowerCase()}` }, ...filter.options]}
              value={params.filters?.[filter.key] ?? ""}
              onValueChange={(value) =>
                commitParams({ filters: { ...params.filters, [filter.key]: value || null } })
              }
              className="h-9"
            />
          </div>
        ))}

        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" leftIcon={<Save className="size-4" />} onClick={() => setSaveOpen(true)}>
            Save view
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Columns3 className="size-4" />}
            onClick={() => setColumnsOpen(true)}
          >
            Columns
          </Button>
          {savedViews.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => setViewsOpen(true)}>
              Views ({savedViews.length})
            </Button>
          ) : null}
          {canExport ? (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Download className="size-4" />}
              onClick={() => downloadCsv(exportFilename ?? viewKey, rows, columns)}
              disabled={rows.length === 0}
            >
              Export
            </Button>
          ) : null}
        </div>
      </div>

      {(activeFilters.length > 0 || params.query) && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-2.5 py-1.5">
          <span className="text-[11px] font-medium text-ink-muted">Filters</span>
          {params.query ? (
            <Chip selected onClick={() => commitParams({ query: "" })}>
              Search: {params.query} <X aria-hidden="true" className="size-3" />
            </Chip>
          ) : null}
          {activeFilters.map(([key, value]) => {
            const filter = filters.find((entry) => entry.key === key);
            const label = filter?.options.find((option) => option.value === value)?.label ?? value;
            return (
              <Chip key={key} selected onClick={() => commitParams({ filters: { ...params.filters, [key]: null } })}>
                {filter?.label ?? key}: {label} <X aria-hidden="true" className="size-3" />
              </Chip>
            );
          })}
          <Button variant="link" size="sm" onClick={clearAll} className="text-[12px]">
            Clear all
          </Button>
        </div>
      )}

      {selected.length > 0 && renderBulkActions ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-teal-50 px-2.5 py-1.5">
          <p className="text-[12px] font-medium text-brand">{selected.length} selected on this page</p>
          {renderBulkActions(selectedRows, () => setSelected([]))}
          <Button variant="ghost" size="sm" onClick={() => setSelected([])} className="ml-auto">
            Clear selection
          </Button>
        </div>
      ) : null}

      {/* body */}
      {query.isError ? (
        <div className="p-6">
          <ErrorState
            title="This list did not load"
            description="Nothing was changed. Retry, or narrow the filters if the request timed out."
            onRetry={() => query.refetch()}
            isRetrying={query.isFetching}
          />
        </div>
      ) : query.isPending ? (
        <TableSkeleton />
      ) : rows.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-body font-medium text-ink">{emptyTitle}</p>
          <p className="mx-auto mt-1 max-w-md text-body-sm text-ink-muted">{emptyBody}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={clearAll}>
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          {/* desktop table */}
          <div
            role="grid"
            aria-label={searchPlaceholder}
            tabIndex={0}
            onKeyDown={onKeyDown}
            className="hidden max-h-[calc(100dvh-260px)] overflow-auto focus-visible:focus-ring focus-visible:outline-none md:block"
          >
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">
                {searchPlaceholder}. Press j and k to move, Enter to open, / to search.
              </caption>
              <thead className="sticky top-0 z-10 bg-surface-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="w-10 px-2 py-0">
                    <input
                      type="checkbox"
                      aria-label="Select all rows on this page"
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? [] : rows.map((row) => row.id))}
                      className="size-4 accent-[var(--color-brand)]"
                    />
                  </th>
                  {visibleColumns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        params.sort === column.key
                          ? params.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                      className={cn(
                        "h-9 px-[var(--admin-cell-x)] text-[11px] font-semibold tracking-wide whitespace-nowrap text-ink-muted uppercase",
                        column.align === "right" && "text-right",
                      )}
                    >
                      {column.sortable ? (
                        <button
                          type="button"
                          onClick={() => sortBy(column.key)}
                          className="inline-flex items-center gap-1 hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
                        >
                          {column.header}
                          {params.sort === column.key ? (
                            params.direction === "asc" ? (
                              <ArrowUp aria-hidden="true" className="size-3" />
                            ) : (
                              <ArrowDown aria-hidden="true" className="size-3" />
                            )
                          ) : null}
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  ))}
                  {rowActions ? <th scope="col" className="w-10 px-2" aria-label="Row actions" /> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const isSelected = selected.includes(row.id);
                  return (
                    <tr
                      key={row.id}
                      aria-selected={isSelected}
                      onClick={() => {
                        setActiveRow(index);
                        onRowClick(row);
                      }}
                      className={cn(
                        "h-[var(--admin-row-height)] cursor-pointer border-b border-line last:border-0 hover:bg-surface-muted",
                        index === activeRow && "bg-teal-50/60",
                        isSelected && "bg-teal-50",
                      )}
                      style={{ fontSize: "var(--admin-table-font)" }}
                    >
                      <td className="w-10 px-2" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select row ${row.id}`}
                          checked={isSelected}
                          onChange={() =>
                            setSelected((current) =>
                              current.includes(row.id)
                                ? current.filter((id) => id !== row.id)
                                : [...current, row.id],
                            )
                          }
                          className="size-4 accent-[var(--color-brand)]"
                        />
                      </td>
                      {visibleColumns.map((column) => (
                        <td
                          key={column.key}
                          className={cn(
                            "max-w-[280px] truncate px-[var(--admin-cell-x)] py-1.5 text-ink",
                            column.align === "right" && "text-right",
                            column.className,
                          )}
                        >
                          {column.render(row)}
                        </td>
                      ))}
                      {rowActions ? (
                        <td className="px-1" onClick={(event) => event.stopPropagation()}>
                          {rowActions(row)}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* mobile cards */}
          <ul className="flex flex-col divide-y divide-line md:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onRowClick(row)}
                  className="flex w-full flex-col gap-1 px-3 py-2.5 text-left hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
                >
                  {visibleColumns
                    .filter((column) => !column.hideOnCard)
                    .slice(0, 4)
                    .map((column, index) => (
                      <span
                        key={column.key}
                        className={cn(
                          "flex items-baseline justify-between gap-3",
                          index === 0 ? "text-[14px] font-medium text-ink" : "text-[12px] text-ink-muted",
                        )}
                      >
                        <span className="min-w-0 truncate">{column.render(row)}</span>
                        <span className="shrink-0 text-[10px] tracking-wide text-ink-muted uppercase">
                          {column.header}
                        </span>
                      </span>
                    ))}
                </button>
              </li>
            ))}
          </ul>

          {/* footer */}
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-2.5 py-2">
            <p className="text-[12px] text-ink-muted">
              {total > 0 ? `${from}–${to} of ${total.toLocaleString("en-NG")}` : "0 rows"}
              {query.isFetching ? " · updating" : ""}
            </p>
            <div className="ml-auto flex items-center gap-1.5">
              <div className="w-[104px]">
                <label htmlFor={`rows-${viewKey}`} className="sr-only">
                  Rows per page
                </label>
                <Select
                  id={`rows-${viewKey}`}
                  size="sm"
                  options={PAGE_SIZES}
                  value={String(params.limit ?? 25)}
                  onValueChange={(value) => commitParams({ limit: Number(value) })}
                  className="h-9"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={pageIndex === 0}
                onClick={() => {
                  const next = cursors.slice(0, -1);
                  setCursors(next.length > 0 ? next : [null]);
                  setPageIndex((index) => Math.max(0, index - 1));
                  onParamsChange({ ...params, cursor: next[next.length - 1] ?? null });
                  setSelected([]);
                }}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!nextCursor}
                onClick={() => {
                  setCursors((current) => [...current, nextCursor]);
                  setPageIndex((index) => index + 1);
                  onParamsChange({ ...params, cursor: nextCursor });
                  setSelected([]);
                }}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <p className="hidden items-center gap-1.5 border-t border-line px-2.5 py-1 text-[11px] text-ink-muted md:flex">
        <Keyboard aria-hidden="true" className="size-3.5" />
        <span>j / k move</span>
        <span aria-hidden="true">·</span>
        <span>Enter opens</span>
        <span aria-hidden="true">·</span>
        <span>Esc closes the panel</span>
        <span aria-hidden="true">·</span>
        <span>/ searches</span>
      </p>

      {/* column visibility */}
      <Dialog open={columnsOpen} onOpenChange={setColumnsOpen}>
        <DialogContent size="sm" aria-describedby="columns-help">
          <DialogHeader>
            <h2 className="text-h3 font-semibold text-ink">Columns</h2>
            <p id="columns-help" className="text-body-sm text-ink-muted">
              Saved on this device for your role. Selection and actions are never hidden.
            </p>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-1.5">
            {columns.map((column) => (
              <label key={column.key} className="flex min-h-11 items-center gap-2 rounded-md px-1 hover:bg-surface-muted">
                <input
                  type="checkbox"
                  checked={!hiddenColumns.includes(column.key)}
                  onChange={() => toggleColumn(column.key)}
                  className="size-4 accent-[var(--color-brand)]"
                />
                <span className="text-body-sm text-ink">{column.header}</span>
              </label>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button size="sm" onClick={() => setColumnsOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* saved views */}
      <Dialog open={viewsOpen} onOpenChange={setViewsOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <h2 className="text-h3 font-semibold text-ink">Saved views</h2>
            <p className="text-body-sm text-ink-muted">Filters, sort and search — not the page you were on.</p>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-1">
            {savedViews.map((view) => (
              <div key={view.id} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5">
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left text-body-sm font-medium text-ink hover:text-brand"
                  onClick={() => applyView(view)}
                >
                  <span className="block truncate">{view.name}</span>
                  <span className="block truncate text-[11px] text-ink-muted">
                    {view.params.query ? `“${view.params.query}” · ` : ""}
                    {Object.values(view.params.filters ?? {}).filter(Boolean).length} filter(s)
                  </span>
                </button>
                <IconButton
                  aria-label={`Delete view ${view.name}`}
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  onClick={() => removeView(view.id)}
                />
              </div>
            ))}
          </DialogBody>
        </DialogContent>
      </Dialog>

      {/* save view */}
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <h2 className="text-h3 font-semibold text-ink">Save this view</h2>
            <p className="text-body-sm text-ink-muted">
              Name it the way you would say it out loud, e.g. &ldquo;Calabar refunds over ₦20k&rdquo;.
            </p>
          </DialogHeader>
          <DialogBody>
            <Input
              label="View name"
              value={viewName}
              onChange={(event) => setViewName(event.target.value)}
              placeholder="Overdue disputes, Calabar"
              autoFocus
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={viewName.trim().length < 3} onClick={saveView}>
              Save view
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Public table: skips server rendering so saved views and columns hydrate cleanly. */
export function AdminDataTable<T extends { id: string }>(props: AdminDataTableProps<T>) {
  const mounted = useMounted();
  if (!mounted) {
    return (
      <div className="rounded-lg border border-line bg-surface">
        <TableSkeleton />
      </div>
    );
  }
  return <InnerTable {...props} />;
}
