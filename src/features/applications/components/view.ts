import type { Application } from "@/features/applications/lib/schema";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/features/applications/lib/status";

export type ApplicationFilter = "all" | ApplicationStatus;
export const APPLICATION_FILTERS: readonly ApplicationFilter[] = ["all", ...APPLICATION_STATUSES];

export function sortApplications(list: readonly Application[]): Application[] {
  return [...list].sort(
    (a, b) => b.appliedAt - a.appliedAt || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
  );
}

// Older copies are ignored so a slow response can't undo a later click; a tie wins (rollback).
export function upsertApplication(list: readonly Application[], next: Application): Application[] {
  const index = list.findIndex((item) => item.id === next.id);
  if (index === -1) return sortApplications([...list, next]);
  const current = list[index];
  if (current && current.updatedAt > next.updatedAt) return [...list];
  const copy = [...list];
  copy[index] = next;
  return current?.appliedAt === next.appliedAt ? copy : sortApplications(copy);
}

export function withoutApplication(list: readonly Application[], id: string): Application[] {
  return list.filter((item) => item.id !== id);
}

export function filterCounts(list: readonly Application[]): Record<ApplicationFilter, number> {
  const counts: Record<ApplicationFilter, number> = {
    all: 0,
    applied: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
    no_reply: 0,
  };
  for (const application of list) {
    counts.all += 1;
    counts[application.status] += 1;
  }
  return counts;
}

export function filterApplications(
  list: readonly Application[],
  filter: ApplicationFilter,
): Application[] {
  return filter === "all" ? [...list] : list.filter((application) => application.status === filter);
}

const sameYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const otherYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatDay(timestamp: number, now: number): string {
  const format =
    new Date(timestamp).getFullYear() === new Date(now).getFullYear() ? sameYear : otherYear;
  return format.format(timestamp);
}

export function applicationAnchor(id: string): string {
  return `application-${id}`;
}
