import * as React from "react";
import { cn } from "@/lib/utils";

export function Alert({
  tone = "error",
  className,
  children,
}: {
  tone?: "error" | "warn" | "info" | "success";
  className?: string;
  children: React.ReactNode;
}) {
  const styles =
    tone === "error"
      ? "border-[var(--color-rose-ink)]/30 bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]"
      : tone === "warn"
        ? "border-[var(--color-amber-ink)]/30 bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]"
        : tone === "success"
          ? "border-[var(--color-sage-ink)]/30 bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]"
          : "border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-ink)]";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed", styles, className)}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-[var(--color-surface-subtle)]", className)}
    />
  );
}
