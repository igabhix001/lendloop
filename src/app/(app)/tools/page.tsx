"use client";

import { useQuery } from "convex/react";
import { BadgeCheck, CalendarDays, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  CONDITION_LABELS,
  formatShortDate,
  type ToolCategory,
} from "@/lib/utils";
import { BorrowRequestDialog } from "@/components/loans/borrow-request-dialog";
import { CategoryIconTile } from "@/components/tools/category-icon";
import { Alert, Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function BrowseToolsPage() {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | undefined>(undefined);
  const [searchText, setSearchText] = useState("");
  const data = useQuery(api.tools.listAuthenticated, {});
  const [requestToolId, setRequestToolId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts = new Map<ToolCategory, number>();
    for (const item of data?.items ?? []) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [data]);

  const filteredItems = useMemo(() => {
    const list = data?.items ?? [];
    const q = searchText.trim().toLowerCase();
    return list.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data, selectedCategory, searchText]);

  const selectedTool = data?.items.find((t) => t._id === requestToolId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
            Browse neighborhood tools
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Live availability pulled from Convex
            {data ? ` · Canonical date ${data.today} (${data.timezone})` : ""}.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search tools"
            placeholder="Search tools…"
            className="pl-9 pr-8"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          {searchText && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchText("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category filter pills with counts + Clear affordance */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="Filter by category">
        <button
          type="button"
          onClick={() => setSelectedCategory(undefined)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            selectedCategory === undefined
              ? "border-[var(--color-forest)] bg-[var(--color-forest)] text-[var(--color-canvas)]"
              : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-border-strong)]"
          }`}
        >
          All
          <span className="tabular-nums opacity-80">{data?.items.length ?? 0}</span>
        </button>

        {CATEGORY_OPTIONS.map((cat) => {
          const count = categoryCounts.get(cat.value) ?? 0;
          const active = selectedCategory === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(active ? undefined : cat.value)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[var(--color-forest)] bg-[var(--color-forest)] text-[var(--color-canvas)]"
                  : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-border-strong)]"
              }`}
            >
              {cat.label}
              <span className="tabular-nums opacity-75">{count}</span>
            </button>
          );
        })}

        {(selectedCategory !== undefined || searchText.trim() !== "") && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(undefined);
              setSearchText("");
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[var(--color-forest)] hover:underline cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </div>

      {data === undefined ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <Skeleton className="h-11 w-11" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-9 w-full" />
            </Card>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-[var(--color-ink)]">
            No tools match your current filter.
          </p>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Try clearing the category filter or search term.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSelectedCategory(undefined);
              setSearchText("");
            }}
          >
            Clear filter
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((tool) => (
            <Card
              key={tool._id}
              className="flex flex-col justify-between gap-4 p-5 transition-colors duration-150 hover:border-[var(--color-border-strong)]"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <CategoryIconTile category={tool.category} />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold text-[var(--color-ink)]">
                      {tool.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                      {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                    </p>
                  </div>
                </div>

                <p className="line-clamp-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {tool.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  {tool.isParticipantOverdue ? (
                    <Badge tone="rose">Overdue return</Badge>
                  ) : tool.availabilityStatus === "available" ? (
                    <Badge tone="sage">Available today</Badge>
                  ) : (
                    <Badge tone="amber">Currently lent</Badge>
                  )}

                  {tool.ownerIsTrustedLender && (
                    <Badge tone="sage">
                      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                      Trusted Lender
                    </Badge>
                  )}
                </div>

                <div className="space-y-1 text-xs text-[var(--color-ink-muted)]">
                  <p>Shared by {tool.ownerDisplayName}{tool.isOwner ? " (you)" : ""}</p>
                  {tool.availabilityStatus === "currently_lent" && (
                    <p className="tabular-nums">
                      {tool.currentReturnDate
                        ? `Current loan ends ${formatShortDate(tool.currentReturnDate)}`
                        : "Check availability for future dates"}
                    </p>
                  )}
                  {tool.bookedWindows.length > 0 && (
                    <p className="flex items-center gap-1 tabular-nums">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Booked:{" "}
                        {tool.bookedWindows
                          .slice(0, 2)
                          .map((w) => `${formatShortDate(w.startDate)}–${formatShortDate(w.endDate)}`)
                          .join(", ")}
                        {tool.bookedWindows.length > 2 ? ` +${tool.bookedWindows.length - 2}` : ""}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                {tool.isOwner ? (
                  <Button variant="outline" size="sm" className="w-full" disabled>
                    Your listing
                  </Button>
                ) : (
                  <Button
                    variant={tool.availabilityStatus === "available" ? "default" : "secondary"}
                    size="sm"
                    className="w-full"
                    onClick={() => setRequestToolId(tool._id)}
                  >
                    {tool.availabilityStatus === "available"
                      ? "Request to borrow"
                      : "Request future dates"}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {data && selectedTool && (
        <BorrowRequestDialog
          open={Boolean(selectedTool)}
          onOpenChange={(open) => {
            if (!open) setRequestToolId(null);
          }}
          today={data.today}
          tool={selectedTool}
        />
      )}

      {data && data.items.length === 0 && (
        <Alert tone="info">No tools have been listed yet. Click &ldquo;List tool&rdquo; to add the first one.</Alert>
      )}
    </div>
  );
}
