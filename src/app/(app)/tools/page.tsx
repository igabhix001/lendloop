"use client";

import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { BadgeCheck, CalendarDays, Search, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  CONDITION_LABELS,
  formatShortDate,
  type ToolCategory,
} from "@/lib/utils";
import { BorrowRequestDialog } from "@/components/loans/borrow-request-dialog";
import { MOTION_EASE, SPRING_INDICATOR } from "@/components/motion/motion-primitives";
import { EmptyShelfIllustration } from "@/components/tools/category-icon";
import { ToolCategoryArtwork } from "@/components/tools/tool-artwork";
import { Alert, Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  SlidingNumber,
  SpotlightCard,
  useSlashFocusShortcut,
} from "@/components/ui/crafted-primitives";
import { Input } from "@/components/ui/input";

export default function BrowseToolsPage() {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | undefined>(undefined);
  const [searchText, setSearchText] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  useSlashFocusShortcut(searchRef);
  const data = useQuery(api.tools.listAuthenticated, {});
  const [requestToolId, setRequestToolId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts = new Map<ToolCategory, number>();
    for (const item of data?.items ?? []) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [data]);

  const availableCount = useMemo(
    () => (data?.items ?? []).filter((t) => t.availabilityStatus === "available").length,
    [data],
  );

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
          <h1 className="font-display text-[1.95rem] font-medium leading-tight tracking-[-0.025em] text-[var(--color-ink)]">
            Browse neighborhood tools
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)] tabular-nums">
            {data ? (
              <>
                <SlidingNumber value={availableCount} className="font-semibold text-[var(--color-forest)]" />{" "}
                of {data.items.length} available today · Canonical date {data.today} ({data.timezone})
              </>
            ) : (
              "Loading live availability from Convex…"
            )}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
            aria-hidden="true"
          />
          <Input
            ref={searchRef}
            type="search"
            aria-label="Search tools"
            aria-keyshortcuts="/"
            placeholder="Search by tool or description…"
            className="rounded-full bg-[var(--color-surface)] pl-9 pr-10"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          {searchText ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchText("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--color-ink-muted)] sm:inline-block"
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {/* Category filter pills with shared layoutId highlight + counts + Clear affordance */}
      <div className="relative">
        <div
          className="flex items-center gap-1.5 overflow-x-auto py-1 pr-8 no-scrollbar"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory(undefined)}
            className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === undefined
                ? "border-transparent text-[var(--color-canvas)]"
                : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-border-strong)]"
            }`}
          >
            {selectedCategory === undefined && (
              <motion.span
                layoutId="category-active-pill"
                transition={SPRING_INDICATOR}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[var(--color-forest)]"
              />
            )}
            <span className="relative z-10">All</span>
            <span className="relative z-10 tabular-nums opacity-80">{data?.items.length ?? 0}</span>
          </button>

          {CATEGORY_OPTIONS.map((cat) => {
            const count = categoryCounts.get(cat.value) ?? 0;
            const active = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setSelectedCategory(active ? undefined : cat.value)}
                className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-transparent text-[var(--color-canvas)]"
                    : count === 0
                      ? "border-[var(--color-border)]/70 bg-[var(--color-surface)]/70 text-[var(--color-ink-muted)] opacity-60 hover:opacity-90"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-border-strong)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="category-active-pill"
                    transition={SPRING_INDICATOR}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[var(--color-forest)]"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
                <span className="relative z-10 tabular-nums opacity-75">{count}</span>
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
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[var(--color-forest)] hover:underline"
            >
              Clear filter
            </button>
          )}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--color-canvas)] to-transparent sm:hidden"
        />
      </div>

      {data === undefined ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden rounded-2xl p-0">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-8 w-full" />
              </div>
            </Card>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="rounded-2xl px-6 py-12 text-center">
          <EmptyShelfIllustration />
          <p className="mt-4 text-sm font-semibold text-[var(--color-ink)]">
            No tools match your current filter.
          </p>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Try clearing the category filter or adjusting your search term.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-5"
            onClick={() => {
              setSelectedCategory(undefined);
              setSearchText("");
            }}
          >
            Clear filter
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((tool, index) => (
            <motion.div
              key={tool._id}
              layout="position"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.28,
                delay: Math.min(index * 0.03, 0.18),
                ease: MOTION_EASE,
              }}
            >
              <SpotlightCard className="editorial-card group flex h-full flex-col justify-between overflow-hidden rounded-2xl p-0 hover:-translate-y-0.5">
                <div>
                  <ToolCategoryArtwork category={tool.category} name={tool.name}>
                    <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                      {tool.isParticipantOverdue ? (
                        <Badge tone="rose" className="border border-white/60 shadow-xs backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-rose-ink)]" aria-hidden="true" />
                          Overdue return
                        </Badge>
                      ) : tool.availabilityStatus === "available" ? (
                        <Badge tone="sage" className="border border-white/60 bg-[var(--color-surface)]/92 shadow-xs backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-forest)]" aria-hidden="true" />
                          Available today
                        </Badge>
                      ) : (
                        <Badge tone="amber" className="border border-white/60 bg-[var(--color-amber-bg)]/95 shadow-xs backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber-ink)]" aria-hidden="true" />
                          Currently lent
                        </Badge>
                      )}
                    </div>

                    {tool.ownerIsTrustedLender && (
                      <div className="absolute right-3 top-3">
                        <Badge tone="sage" className="border border-white/60 bg-[var(--color-surface)]/92 shadow-xs backdrop-blur-sm">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Trusted
                        </Badge>
                      </div>
                    )}
                  </ToolCategoryArtwork>

                  <div className="space-y-2.5 p-4 pb-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="truncate text-[0.98rem] font-semibold tracking-[-0.012em] text-[var(--color-ink)]">
                          {tool.name}
                        </h2>
                        <span className="shrink-0 text-[11px] font-medium text-[var(--color-ink-muted)]">
                          {CONDITION_LABELS[tool.condition]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        {CATEGORY_LABELS[tool.category]}
                      </p>
                    </div>

                    <p className="line-clamp-2 text-[0.84rem] leading-relaxed text-[var(--color-ink-muted)]">
                      {tool.description}
                    </p>

                    <div className="space-y-1 border-t border-[var(--color-border)]/70 pt-2.5 text-xs text-[var(--color-ink-muted)]">
                      <p>
                        Shared by{" "}
                        <span className="font-medium text-[var(--color-ink)]">
                          {tool.ownerDisplayName}
                          {tool.isOwner ? " (you)" : ""}
                        </span>
                      </p>
                      {tool.availabilityStatus === "currently_lent" && (
                        <p className="tabular-nums">
                          {tool.currentReturnDate
                            ? `Current loan ends ${formatShortDate(tool.currentReturnDate)}`
                            : "Check availability for future dates"}
                        </p>
                      )}
                      {tool.bookedWindows.length > 0 && (
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[var(--color-forest)]" aria-hidden="true" />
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
                </div>

                <div className="px-4 pb-4 pt-1">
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
              </SpotlightCard>
            </motion.div>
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
        <Alert tone="info">
          No tools have been listed yet. Click &ldquo;List tool&rdquo; to add the first one.
        </Alert>
      )}
    </div>
  );
}
