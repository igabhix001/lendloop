"use client";

import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  extractErrorMessage,
  formatInclusiveDays,
  formatShortDate,
} from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

interface BorrowToolSummary {
  _id: Id<"tools">;
  name: string;
  ownerDisplayName: string;
  hasOverdueBlock: boolean;
  bookedWindows: Array<{ startDate: string; endDate: string }>;
}

function BorrowRequestForm({
  today,
  tool,
  onClose,
}: {
  today: string;
  tool: BorrowToolSummary;
  onClose: () => void;
}) {
  const requestLoan = useMutation(api.loans.request);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDaysIso(today, 2));
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const maxHorizon = addDaysIso(today, 180);
  const inclusiveDays =
    startDate && endDate && endDate >= startDate ? formatInclusiveDays(startDate, endDate) : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (inclusiveDays < 1 || inclusiveDays > 30) {
      setError("Loans must be between 1 and 30 inclusive calendar days.");
      return;
    }
    setSubmitting(true);
    try {
      await requestLoan({
        toolId: tool._id,
        startDate,
        endDate,
        note: note.trim() || undefined,
      });
      setSuccess(true);
      setTimeout(() => onClose(), 700);
    } catch (err) {
      setError(extractErrorMessage(err, "Could not submit your borrow request."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {tool.hasOverdueBlock && (
        <Alert tone="warn">
          This tool currently has an unreturned prior loan. You can submit a request, though the
          lender cannot approve new loans until it is returned.
        </Alert>
      )}
      {tool.bookedWindows.length > 0 && (
        <Alert tone="info">
          Already booked:{" "}
          {tool.bookedWindows
            .map((w) => `${formatShortDate(w.startDate)}–${formatShortDate(w.endDate)}`)
            .join(", ")}
          .
        </Alert>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">Request sent. Track it in My requests.</Alert>}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/50 p-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label
            htmlFor="req-start"
            className="text-xs uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Start date
          </Label>
          <Input
            id="req-start"
            type="date"
            className="font-mono tabular-nums"
            min={today}
            max={maxHorizon}
            value={startDate}
            onChange={(e) => {
              const next = e.target.value;
              setStartDate(next);
              if (endDate < next) setEndDate(next);
            }}
            required
          />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="req-end"
            className="text-xs uppercase tracking-wider text-[var(--color-ink-muted)]"
          >
            Return date
          </Label>
          <Input
            id="req-end"
            type="date"
            className="font-mono tabular-nums"
            min={startDate || today}
            max={maxHorizon}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </div>
      </div>

      <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
        {inclusiveDays > 0
          ? `${inclusiveDays} inclusive day${inclusiveDays === 1 ? "" : "s"} · max 30 days`
          : "Pick a return date on or after the start date."}
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="req-note">Note for owner (optional)</Label>
        <Textarea
          id="req-note"
          placeholder="e.g. Weekend shelving project, can pick up Saturday morning."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          className="min-h-[76px]"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting || success}>
          {submitting ? "Sending…" : "Send request"}
        </Button>
      </div>
    </form>
  );
}

export function BorrowRequestDialog({
  open,
  onOpenChange,
  today,
  tool,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  today: string;
  tool: BorrowToolSummary | null;
}) {
  if (!tool) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request “{tool.name}”</DialogTitle>
          <DialogDescription>
            Shared by {tool.ownerDisplayName}. Choose inclusive dates (max 30 days, up to 180 days
            ahead).
          </DialogDescription>
        </DialogHeader>
        {open && (
          <BorrowRequestForm
            key={`${tool._id}:${today}`}
            today={today}
            tool={tool}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
