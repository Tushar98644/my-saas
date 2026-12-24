import { APP_CHROME_NAMESPACES } from "@/i18n/app-namespaces";
import type { Namespace } from "@/i18n/messages";

export const DASHBOARD_NAMESPACES = [
  ...APP_CHROME_NAMESPACES,
  "common",
  "dashboard",
  "jobs",
  "jobsShared",
  "applications",
  "letters",
  "workProfile",
  "accountMenu",
  "boardFrame",
] as const satisfies readonly Namespace[];
