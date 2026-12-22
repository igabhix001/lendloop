"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { CATEGORY_LABELS, cn } from "@/lib/utils";
import { CategoryIconTile, EmptyShelfIllustration } from "@/components/tools/category-icon";
import { StaggerGrid, StaggerItem } from "@/components/motion/motion-primitives";
import { Skeleton } from "@/components/ui/alert";

/**
 * Live read-only public catalog fetched directly from Convex.
 * Strictly renders ONLY { name, category } — zero IDs, owners, descriptions, or badges.
 */
export function PublicCatalogGrid({ variant = "full" }: { variant?: "preview" | "full" }) {
  const tools = useQuery(api.tools.listPublicAvailable);

  if (tools === undefined) {
    const count = variant === "preview" ? 4 : 6;
    return (
      <div
        aria-label="Loading available tools"
        className={
          variant === "preview"
            ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
            : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
          >
            <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-10 text-center">
        <EmptyShelfIllustration />
        <p className="mt-4 text-sm font-semibold text-[var(--color-ink)]">
          Every tool is currently out with neighbors
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-ink-muted)]">
          Sign in to share something sitting idle in your garage or check back once returns roll in.
        </p>
      </div>
    );
  }

  const displayed = variant === "preview" ? tools.slice(0, 4) : tools;
  const remainderLg = variant === "full" ? tools.length % 3 : 0;

  return (
    <StaggerGrid
      className={
        variant === "preview"
          ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
          : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      }
    >
      {displayed.map((tool, index) => (
        <StaggerItem key={`${tool.name}:${tool.category}:${index}`}>
          <div className="flex h-full items-center gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <CategoryIconTile
              category={tool.category}
              size={variant === "preview" ? "sm" : "md"}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.92rem] font-semibold tracking-[-0.01em] text-[var(--color-ink)]">
                {tool.name}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                <span>{CATEGORY_LABELS[tool.category]}</span>
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[var(--color-border-strong)]/60" />
                <span className="font-medium text-[var(--color-forest)]">Available</span>
              </p>
            </div>
          </div>
        </StaggerItem>
      ))}
      {remainderLg !== 0 && (
        <StaggerItem
          className={cn(
            "flex",
            remainderLg === 1 ? "lg:col-span-2" : "lg:col-span-1",
            tools.length % 2 === 1 ? "sm:col-span-1" : "sm:col-span-2 lg:col-span-1",
          )}
        >
          <Link
            href="/sign-in"
            className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-dashed border-[var(--color-border-strong)]/60 bg-[var(--color-surface-subtle)]/70 p-4 text-left transition-all duration-150 hover:border-[var(--color-forest)] hover:bg-[var(--color-sage)]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-forest)]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-forest)] transition-transform duration-150 group-hover:scale-105"
              >
                <Plus className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  Have a tool sitting idle?
                </p>
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                  Sign in to share it with neighbors in under a minute.
                </p>
              </div>
            </div>
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--color-forest)] transition-transform duration-150 group-hover:translate-x-1"
            />
          </Link>
        </StaggerItem>
      )}
    </StaggerGrid>
  );
}
