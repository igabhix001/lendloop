"use client";

import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  CATEGORY_OPTIONS,
  CONDITION_OPTIONS,
  extractErrorMessage,
  type ToolCategory,
  type ToolCondition,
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
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ToolFormInitial {
  _id: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  description: string;
}

function ToolFormFields({
  mode,
  initial,
  onClose,
}: {
  mode: "create" | "edit";
  initial?: ToolFormInitial;
  onClose: () => void;
}) {
  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);

  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState<ToolCategory>(initial?.category ?? "power_tools");
  const [condition, setCondition] = useState<ToolCondition>(initial?.condition ?? "good");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    if (trimmedName.length < 3 || trimmedName.length > 80) {
      setError("Tool name must be between 3 and 80 characters.");
      return;
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > 500) {
      setError("Short description must be between 10 and 500 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "edit" && initial) {
        await updateTool({
          toolId: initial._id,
          name: trimmedName,
          category,
          condition,
          description: trimmedDesc,
        });
      } else {
        await createTool({
          name: trimmedName,
          category,
          condition,
          description: trimmedDesc,
        });
      }
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, "Could not save your tool listing."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}

      <div className="space-y-1.5">
        <Label htmlFor="tool-name">Tool name</Label>
        <Input
          id="tool-name"
          placeholder="e.g. Cordless Hammer Drill (18V)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tool-category">Category</Label>
          <NativeSelect
            id="tool-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ToolCategory)}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tool-condition">Condition</Label>
          <NativeSelect
            id="tool-condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value as ToolCondition)}
          >
            {CONDITION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="tool-description">Short description</Label>
        <Textarea
          id="tool-description"
          placeholder="Include accessories, battery status, or pickup notes (no street address)."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          required
        />
        <p className="text-xs text-[var(--color-ink-muted)]">
          {description.trim().length}/500 characters (min 10). Do not include private addresses or
          phone numbers.
        </p>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : mode === "edit" ? "Save changes" : "Publish listing"}
        </Button>
      </div>
    </form>
  );
}

export function ToolFormDialog({
  open,
  onOpenChange,
  mode,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initial?: ToolFormInitial;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit tool listing" : "List a tool"}</DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? "Update your tool details. Existing loans keep a snapshot of the tool name."
              : "Share a tool with neighbors. Public visitors only see its name and category."}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <ToolFormFields
            key={initial?._id ?? "new"}
            mode={mode}
            initial={initial}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
