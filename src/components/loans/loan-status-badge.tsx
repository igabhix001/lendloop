"use client";

import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  ClockAlert,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function LoanStatusBadge({
  status,
  isOverdue,
  isStalePending,
  blockedByOverdueCustody,
}: {
  status: "pending" | "approved" | "declined" | "cancelled" | "expired" | "returned";
  isOverdue?: boolean;
  isStalePending?: boolean;
  blockedByOverdueCustody?: boolean;
}) {
  if (isOverdue) {
    return (
      <Badge tone="rose">
        <ClockAlert className="h-3 w-3" aria-hidden="true" />
        Overdue
      </Badge>
    );
  }
  if (isStalePending) {
    return (
      <Badge tone="stone">
        <Clock className="h-3 w-3" aria-hidden="true" />
        Expired
      </Badge>
    );
  }
  if (status === "approved" && blockedByOverdueCustody) {
    return (
      <Badge tone="amber">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Approved · awaiting prior return
      </Badge>
    );
  }
  switch (status) {
    case "pending":
      return (
        <Badge tone="amber">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Pending
        </Badge>
      );
    case "approved":
      return (
        <Badge tone="sage">
          <CalendarClock className="h-3 w-3" aria-hidden="true" />
          Approved
        </Badge>
      );
    case "returned":
      return (
        <Badge tone="sage">
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Returned
        </Badge>
      );
    case "declined":
      return (
        <Badge tone="stone">
          <Ban className="h-3 w-3" aria-hidden="true" />
          Declined
        </Badge>
      );
    case "cancelled":
      return (
        <Badge tone="stone">
          <Ban className="h-3 w-3" aria-hidden="true" />
          Cancelled
        </Badge>
      );
    case "expired":
      return (
        <Badge tone="stone">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Expired
        </Badge>
      );
    default:
      return (
        <Badge tone="stone">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          {status}
        </Badge>
      );
  }
}
