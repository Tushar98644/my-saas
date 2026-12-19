import { APP_CHROME_NAMESPACES } from "@/i18n/app-namespaces";
import type { Namespace } from "@/i18n/messages";

// The messages the dashboard's client components read; the layout sends only these to the browser.
export const DASHBOARD_NAMESPACES = [
  ...APP_CHROME_NAMESPACES,
  // Otto's name, for every picture of him drawn without a title.
  "common",
  "dashboard",
  "jobs",
  "jobsShared",
  "applications",
  "letters",
  "workProfile",
  // The phone bar's account menu.
  "accountMenu",
  // The nav and the Get Pro sheet shared with the job board.
  "boardFrame",
] as const satisfies readonly Namespace[];

// Read by one page's parts only, so the page sends them in its own MessagesFor and every other page stays lighter.
export const PAGE_NAMESPACES: Readonly<Record<string, readonly Namespace[]>> = {};
