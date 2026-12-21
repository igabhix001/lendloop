"use client";

import { BellRing, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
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
      <p className="text-xs text-[var(--color-ink-muted)]">No automation activity recorded yet.</p>
    );
  }

  return (
    <ul className="space-y-2 border-l border-[var(--color-border)] pl-3">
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
        const toneClass = isError
          ? "text-[var(--color-rose-ink)]"
          : isReminder || isSent
            ? "text-[var(--color-sage-ink)]"
            : "text-[var(--color-amber-ink)]";

        return (
          <li key={`${evt.kind}:${evt.updatedAt}:${idx}`} className="flex items-start gap-2 text-xs">
            <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${toneClass}`} aria-hidden="true" />
            <div className="min-w-0">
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
