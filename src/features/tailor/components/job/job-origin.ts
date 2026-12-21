import { ROUTES } from "@/components/site/routes";
import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";

// Where a job was when its Tailor button was pressed, so the studio can bring the person back to that very job.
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

// No origin: the job came from the job board, or from a link that names only the job.
export function rememberJobOrigin(jobId: string, from: JobOrigin | null): void {
  const others = origins().filter(([id]) => id !== jobId);
  writeJsonItem(KEY, (from ? [...others, [jobId, from]] : others).slice(-KEPT), "session");
}

function originOf(jobId: string): JobOrigin | null {
  return origins().find(([id]) => id === jobId)?.[1] ?? null;
}

// The job itself, on the page it was tailored from; the board shows any job by its id.
export function jobHref(jobId: string): string {
  const from = originOf(jobId);
  if (from === "applications") return ROUTES.dashboardApplications;
  const page = from === "matches" ? ROUTES.dashboardJobs : ROUTES.home;
  return `${page}?job=${encodeURIComponent(jobId)}`;
}

// Where the next job is, once this one is sent.
export function nextJobsHref(jobId: string | null): string {
  const from = jobId ? originOf(jobId) : "matches";
  return from === null ? ROUTES.home : ROUTES.dashboardJobs;
}
