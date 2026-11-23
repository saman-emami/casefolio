import type { CaseStatus } from "./types";

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function statusLabel(status: string) {
  const labels: Record<string, string> = {
    open: "Collecting",
    approving: "In approval",
    sealed: "Sealed",
    returned: "Returned",
    draft: "Draft",
    published: "Published",
    proposed: "Proposed",
    active: "Active",
    declined: "Declined",
    revoked: "Revoked",
  };
  return labels[status] ?? status;
}

export function caseStatusTone(status: CaseStatus | string) {
  if (status === "sealed" || status === "active" || status === "published") {
    return "bg-success/15 text-success";
  }
  if (status === "approving" || status === "proposed") {
    return "bg-warning/15 text-warning";
  }
  if (status === "returned" || status === "declined" || status === "revoked") {
    return "bg-destructive/15 text-destructive";
  }
  return "bg-foreground/8 text-foreground";
}

export function directionLabel(direction: string) {
  if (direction === "mutual") return "Both offices can read";
  if (direction === "proposer_shares") return "Only the partner can read our fields";
  return "Only we can read their fields";
}
