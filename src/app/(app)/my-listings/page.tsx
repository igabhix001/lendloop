"use client";

import { useQuery } from "convex/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type ToolCategory,
  type ToolCondition,
} from "@/lib/utils";
import { CategoryIconTile } from "@/components/tools/category-icon";
import { DeleteListingDialog } from "@/components/tools/delete-listing-dialog";
import { ToolFormDialog } from "@/components/tools/tool-form-dialog";
import { Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function MyListingsPage() {
  const listings = useQuery(api.tools.listMyListings);
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<{
    _id: Id<"tools">;
    name: string;
    category: ToolCategory;
    condition: ToolCondition;
    description: string;
  } | null>(null);
  const [deleteItem, setDeleteItem] = useState<{
    _id: Id<"tools">;
    name: string;
    unreturnedApprovedCount: number;
    hasOverdueLoan: boolean;
  } | null>(null);

  const activeListings = (listings ?? []).filter((t) => t.archivedAt === undefined);
  const archivedListings = (listings ?? []).filter((t) => t.archivedAt !== undefined);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
            My listings
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Manage tools you share with neighbors. Listings with unreturned loans cannot be deleted.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add listing
        </Button>
      </div>

      {listings === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="flex items-center gap-4 p-4">
              <Skeleton className="h-11 w-11" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </Card>
          ))}
        </div>
      ) : activeListings.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-[var(--color-ink)]">
            You haven&apos;t listed any tools yet.
          </p>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Share a drill, tent, or kitchen appliance with neighbors in under a minute.
          </p>
          <Button className="mt-4" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            List your first tool
          </Button>
        </Card>
      ) : (
        <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          {activeListings.map((tool) => (
            <div
              key={tool._id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <CategoryIconTile category={tool.category} size="sm" />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-[var(--color-ink)]">
                      {tool.name}
                    </h2>
                    {tool.hasOverdueLoan ? (
                      <Badge tone="rose">Overdue return</Badge>
                    ) : tool.availabilityStatus === "available" ? (
                      <Badge tone="sage">Available</Badge>
                    ) : (
                      <Badge tone="amber">Currently lent</Badge>
                    )}
                    {tool.unreturnedApprovedCount > 0 && !tool.hasOverdueLoan && (
                      <Badge tone="outline">
                        {tool.unreturnedApprovedCount} approved
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                  </p>
                  <p className="line-clamp-1 text-xs text-[var(--color-ink-muted)]">
                    {tool.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setEditItem({
                      _id: tool._id,
                      name: tool.name,
                      category: tool.category,
                      condition: tool.condition,
                      description: tool.description,
                    })
                  }
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[var(--color-rose-ink)] hover:bg-[var(--color-rose-bg)]"
                  onClick={() =>
                    setDeleteItem({
                      _id: tool._id,
                      name: tool.name,
                      unreturnedApprovedCount: tool.unreturnedApprovedCount,
                      hasOverdueLoan: tool.hasOverdueLoan,
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {archivedListings.length > 0 && (
        <section className="space-y-3 pt-4">
          <h2 className="text-sm font-semibold text-[var(--color-ink-muted)]">
            Archived history ({archivedListings.length})
          </h2>
          <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)]/50">
            {archivedListings.map((tool) => (
              <div key={tool._id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--color-ink-muted)]">
                    {tool.name}
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {CATEGORY_LABELS[tool.category]} ·{" "}
                    {tool.archiveReason === "admin_removed"
                      ? "Removed by administrator"
                      : "Deleted by you"}
                  </p>
                </div>
                <Badge tone="stone">Archived</Badge>
              </div>
            ))}
          </div>
        </section>
      )}

      <ToolFormDialog open={createOpen} onOpenChange={setCreateOpen} mode="create" />
      <ToolFormDialog
        open={Boolean(editItem)}
        onOpenChange={(open) => {
          if (!open) setEditItem(null);
        }}
        mode="edit"
        initial={editItem ?? undefined}
      />
      <DeleteListingDialog
        open={Boolean(deleteItem)}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null);
        }}
        tool={deleteItem}
      />
    </div>
  );
}
