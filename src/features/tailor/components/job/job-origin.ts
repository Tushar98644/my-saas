import { ROUTES } from "@/components/site/routes";
import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";

export type JobOrigin = "matches" | "applications";

const KEY = "otto-job-origins-v1";
const KEPT = 20;

const isEntry = (value: unknown): value is [string, JobOrigin] =>
  Array.isArray(value) &&
  typeof value[0] === "string" &&
  (value[1] === "matches" || value[1] === "applications");

function origins(): [string, JobOrigin][] {
  const saved = readJsonItem(KEY, "session");
  return Array.isArray(saved) ? saved.filter(isEntry) : [];
}

export function rememberJobOrigin(jobId: string, from: JobOrigin | null): void {
  const others = origins().filter(([id]) => id !== jobId);
  writeJsonItem(KEY, (from ? [...others, [jobId, from]] : others).slice(-KEPT), "session");
}

function originOf(jobId: string): JobOrigin | null {
  return origins().find(([id]) => id === jobId)?.[1] ?? null;
}

export function jobHref(jobId: string): string {
  const from = originOf(jobId);
  if (from === "applications") return ROUTES.dashboardApplications;
  const page = from === "matches" ? ROUTES.dashboardJobs : ROUTES.home;
  return `${page}?job=${encodeURIComponent(jobId)}`;
}

export function nextJobsHref(jobId: string | null): string {
  const from = jobId ? originOf(jobId) : "matches";
  return from === null ? ROUTES.home : ROUTES.dashboardJobs;
}
