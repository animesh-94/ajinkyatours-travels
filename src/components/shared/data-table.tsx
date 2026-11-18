"use client";

import * as React from "react";
import { ArrowDownUp } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export interface DataTableFilterOption {
  value: string;
  label: string;
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  searchPlaceholder?: string;
  matchesSearch?: (row: T, query: string) => boolean;
  filterOptions?: DataTableFilterOption[];
  matchesFilter?: (row: T, filterValue: string) => boolean;
  isLoading?: boolean;
  emptyTitle: string;
  emptyDescription: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  searchPlaceholder = "Search...",
  matchesSearch,
  filterOptions,
  matchesFilter,
  isLoading = false,
  emptyTitle,
  emptyDescription,
  onRowClick,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState("");
  const [filterVal, setFilterVal] = React.useState("ALL");
  const [sortKey, setSortKey] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");

  const processedRows = React.useMemo(() => {
    let result = rows;
    if (filterVal !== "ALL" && matchesFilter) {
      result = result.filter((row) => matchesFilter(row, filterVal));
    }
    if (query.trim() && matchesSearch) {
      const q = query.trim().toLowerCase();
      result = result.filter((row) => matchesSearch(row, q));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getter = col.sortValue;
        result = [...result].sort((a, b) => {
          const av = getter(a);
          const bv = getter(b);
          const cmp =
            typeof av === "number" && typeof bv === "number"
              ? av - bv
              : String(av).localeCompare(String(bv));
          return sortDir === "asc" ? cmp : -cmp;
        });
      }
    }
    return result;
  }, [rows, filterVal, matchesFilter, query, matchesSearch, sortKey, sortDir, columns]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return (
    <div className="space-y-3">
      {(matchesSearch || filterOptions) ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {matchesSearch ? (
            <div className="w-full sm:max-w-xs">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </div>
          ) : null}

          {filterOptions ? (
            <div className="flex flex-wrap gap-1.5">
              {filterOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilterVal(opt.value)}
                  className={cn(
                    "min-h-[44px] rounded-sm border px-3 text-sm font-semibold transition-colors cursor-pointer",
                    filterVal === opt.value
                      ? "border-saffron bg-saffron text-saffron-ink"
                      : "border-border bg-surface text-text-secondary hover:bg-surface-elevated",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-2 rounded-md border border-border bg-surface p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : processedRows.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={query || filterVal !== "ALL" ? "Reset filters" : undefined}
          onAction={() => {
            setQuery("");
            setFilterVal("ALL");
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-surface">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-surface-elevated text-xs font-semibold uppercase tracking-wide text-text-muted">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3",
                      col.align === "right" ? "text-right" : "text-left",
                    )}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 hover:text-text-primary cursor-pointer"
                      >
                        <span>{col.header}</span>
                        <ArrowDownUp className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-base">
              {processedRows.map((row) => (
                <tr
                  key={getRowId(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "transition-colors",
                    onRowClick
                      ? "cursor-pointer hover:bg-surface-elevated/70"
                      : undefined,
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3 text-text-primary",
                        col.align === "right" ? "text-right" : "text-left",
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

