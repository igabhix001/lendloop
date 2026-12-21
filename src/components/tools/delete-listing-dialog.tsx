"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { extractErrorMessage } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DeleteListingDialog({
  open,
  onOpenChange,
  tool,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tool: {
    _id: Id<"tools">;
    name: string;
    unreturnedApprovedCount: number;
    hasOverdueLoan: boolean;
  } | null;
}) {
  const removeTool = useMutation(api.tools.remove);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!tool) return null;
  const blocked = tool.unreturnedApprovedCount > 0;

  async function handleConfirm() {
    if (!tool) return;
    setError(null);
    setSubmitting(true);
    try {
      await removeTool({ toolId: tool._id });
      onOpenChange(false);
    } catch (err) {
      setError(extractErrorMessage(err, "Could not delete listing."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{tool.name}”?</DialogTitle>
          <DialogDescription>
            {blocked
              ? "Deletion is blocked while approved loans or upcoming reservations remain unreturned."
              : "Listings with past loans are archived to preserve history; unused listings are deleted permanently."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {blocked && (
            <Alert tone="warn">
              {tool.hasOverdueLoan
                ? "This tool has an overdue unreturned loan. Mark it returned in Incoming requests before deleting."
                : `This tool has ${tool.unreturnedApprovedCount} active or upcoming approved reservation(s). Complete all returns first.`}
            </Alert>
          )}
          {error && <Alert tone="error">{error}</Alert>}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            {!blocked && (
              <Button variant="destructive" onClick={handleConfirm} disabled={submitting}>
                {submitting ? "Removing…" : "Delete listing"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
