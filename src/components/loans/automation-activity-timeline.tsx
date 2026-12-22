"use client";

import { AlertTriangle, BellRing, CheckCircle2, Clock } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

export interface AutomationEventItem {
  kind: string;
  summary: string;
  updatedAt: number;
}

export function AutomationActivityTimeline({
  events,
}: {
  events: AutomationEventItem[];
}) {
  if (events.length === 0) {
    return (
      <p className="inline-flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
        <Clock className="h-3.5 w-3.5 opacity-65" aria-hidden="true" />
        No automation activity recorded yet.
      </p>
    );
  }

  return (
    <ul className="relative space-y-2.5 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-[var(--color-border)]">
      {events.map((evt, idx) => {
        const isError = evt.kind.includes("failed");
        const isReminder = evt.kind === "reminder_sent";
        const isSent = evt.kind === "notification_sent";
        const Icon = isError
          ? AlertTriangle
          : isReminder
            ? BellRing
            : isSent
              ? CheckCircle2
              : Clock;
        const badgeClass = isError
          ? "border-[var(--color-rose-ink)]/20 bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]"
          : isReminder || isSent
            ? "border-[var(--color-forest)]/15 bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]"
            : "border-[var(--color-amber-ink)]/20 bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]";

        return (
          <li
            key={`${evt.kind}:${evt.updatedAt}:${idx}`}
            className="relative flex items-start gap-2.5 text-xs"
          >
            <span
              className={`relative z-10 inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border ${badgeClass}`}
            >
              <Icon className="h-3 w-3" aria-hidden="true" />
            </span>
            <div className="min-w-0 pt-0.5 leading-snug">
              <span className="font-medium text-[var(--color-ink)]">{evt.summary}</span>
              <span className="ml-1.5 text-[var(--color-ink-muted)] tabular-nums">
                · {formatRelativeTime(evt.updatedAt)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
