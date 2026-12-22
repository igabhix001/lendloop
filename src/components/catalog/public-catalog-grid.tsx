"use client";

import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Lock, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import { CATEGORY_LABELS, cn, type ToolCategory } from "@/lib/utils";
import { CategoryIconTile, EmptyShelfIllustration } from "@/components/tools/category-icon";
import { MOTION_EASE, SPRING_INDICATOR } from "@/components/motion/motion-primitives";
import { Skeleton } from "@/components/ui/alert";
import { SlidingNumber, SpotlightCard } from "@/components/ui/crafted-primitives";

/**
 * Live read-only public catalog fetched directly from Convex.
 * Strictly consumes and renders ONLY { name, category } — zero IDs, owners,
 * descriptions, conditions, or Trusted Lender badges.
 *
 * Visual composition combines:
 * - coss.com/ui recessed Frame + FramePanel
 * - motion-primitives.com layoutId gliding category tabs
 * - animate-ui.com SlidingNumber ready counter
 * - reactbits.dev / ui.aceternity.com subtle sage SpotlightCard hover wash
 */
export function PublicCatalogGrid({ variant = "full" }: { variant?: "preview" | "full" }) {
  const tools = useQuery(api.tools.listPublicAvailable);
  const [activeCategory, setActiveCategory] = useState<ToolCategory | "all">("all");

  const categories = useMemo(() => {
    const counts = new Map<ToolCategory, number>();
    for (const t of tools ?? []) {
      counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) =>
      CATEGORY_LABELS[a[0]].localeCompare(CATEGORY_LABELS[b[0]]),
    );
  }, [tools]);

  const filteredTools = useMemo(() => {
    if (!tools) return [];
    if (activeCategory === "all") return tools;
    return tools.filter((t) => t.category === activeCategory);
  }, [tools, activeCategory]);

  if (tools === undefined) {
    return (
      <div
        aria-label="Loading available tools"
        className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/75 p-3 sm:p-4"
      >
        <div className="overflow-hidden rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
            <Skeleton className="h-7 w-56 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <div className="grid grid-cols-1 divide-y divide-[var(--color-border)]/70 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/75 p-3 sm:p-4">
        <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-12 text-center">
          <EmptyShelfIllustration />
          <p className="mt-4 text-sm font-semibold text-[var(--color-ink)]">
            Every tool is currently out with neighbors
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-ink-muted)]">
            Sign in to share something sitting idle in your garage or check back once returns roll
            in.
          </p>
        </div>
      </div>
    );
  }

  if (variant === "preview") {
    return (
      <ul aria-label="Available tools preview" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tools.slice(0, 4).map((tool, index) => (
          <li
            key={`${tool.name}:${tool.category}:${index}`}
            className="flex items-center gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
          >
            <CategoryIconTile category={tool.category} name={tool.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--color-ink)]">{tool.name}</p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                {CATEGORY_LABELS[tool.category]}
              </p>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const effectiveCategory =
    activeCategory !== "all" && !categories.some(([c]) => c === activeCategory)
      ? "all"
      : activeCategory;

  return (
    <div className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/80 p-2.5 shadow-[var(--shadow-soft)] sm:p-4">
      {/* Inner coss.com/ui FramePanel */}
      <div className="overflow-hidden rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]">
        {/* Interactive tab bar + live counter */}
        <div className="flex flex-col gap-3 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/60 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter available tools by category"
            className="flex items-center gap-1 overflow-x-auto py-0.5 no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveCategory === "all"}
              onClick={() => setActiveCategory("all")}
              className={cn(
                "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                effectiveCategory === "all"
                  ? "text-[var(--color-canvas)]"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]",
              )}
            >
              {effectiveCategory === "all" && (
                <motion.span
                  layoutId="public-catalog-tab"
                  transition={SPRING_INDICATOR}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[var(--color-forest)]"
                />
              )}
              <span className="relative z-10">All</span>
              <span className="relative z-10 tabular-nums opacity-80">{tools.length}</span>
            </button>

            {categories.map(([cat, count]) => {
              const active = effectiveCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "text-[var(--color-canvas)]"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="public-catalog-tab"
                      transition={SPRING_INDICATOR}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[var(--color-forest)]"
                    />
                  )}
                  <span className="relative z-10">{CATEGORY_LABELS[cat]}</span>
                  <span className="relative z-10 tabular-nums opacity-75">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs text-[var(--color-ink-muted)]">
            <span className="relative inline-flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-forest)] opacity-45 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-forest)]" />
            </span>
            <span>
              <SlidingNumber
                value={filteredTools.length}
                className="font-semibold text-[var(--color-ink)]"
              />{" "}
              ready today
            </span>
          </div>
        </div>

        {/* Crisp 2-column ledger grid with accurate tool icons & hover invite */}
        <ul
          aria-label="Available tools"
          className="grid grid-cols-1 md:grid-cols-2"
        >
          {filteredTools.map((tool, index) => (
            <motion.li
              key={`${tool.name}:${tool.category}:${index}`}
              layout="position"
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{
                duration: 0.24,
                delay: Math.min(index * 0.025, 0.14),
                ease: MOTION_EASE,
              }}
              className="border-b border-[var(--color-border)]/75 md:odd:border-r"
            >
              <Link
                href="/sign-in"
                className="block focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-forest)]"
              >
                <SpotlightCard className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-[var(--color-canvas)]/70 sm:px-6 sm:py-4.5">
                  <div className="transition-transform duration-200 group-hover:scale-105">
                    <CategoryIconTile category={tool.category} name={tool.name} size="lg" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.95rem] font-semibold tracking-[-0.012em] text-[var(--color-ink)]">
                      {tool.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                      <span>{CATEGORY_LABELS[tool.category]}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--color-forest)] sm:hidden">
                        <span aria-hidden="true">·</span>
                        Available
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden items-center gap-1.5 rounded-full bg-[var(--color-sage-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-sage-ink)] transition-colors group-hover:bg-[var(--color-forest)] group-hover:text-[var(--color-canvas)] sm:inline-flex">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--color-forest)] group-hover:bg-[var(--color-honey)]"
                      />
                      <span className="group-hover:hidden">Available</span>
                      <span className="hidden group-hover:inline">Request</span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="hidden h-3 w-3 group-hover:inline"
                      />
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 text-[var(--color-forest)]/75 sm:hidden"
                    />
                  </div>
                </SpotlightCard>
              </Link>
            </motion.li>
          ))}
        </ul>

        {/* Editorial dark-forest Frame footer CTA */}
        <div className="flex flex-col items-start justify-between gap-4 bg-[var(--color-forest)] px-5 py-5 text-[var(--color-canvas)] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[var(--color-honey)]"
            >
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">
                Have a tool sitting idle in your garage?
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-canvas)]/78">
                <Lock className="mr-1.5 inline h-3 w-3 align-[-2px] text-[var(--color-honey)]" aria-hidden="true" />
                Names &amp; categories only while signed out · Full details unlock after sign-in.
              </p>
            </div>
          </div>

          <Link
            href="/sign-in"
            className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--color-honey)] px-4 py-2 text-xs font-semibold text-[var(--color-forest-deep)] transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-honey)]"
          >
            Sign in to list or borrow
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
