import { APP_CHROME_NAMESPACES } from "@/i18n/app-namespaces";
import type { Namespace } from "@/i18n/messages";

export const STUDIO_NAMESPACES = [
  ...APP_CHROME_NAMESPACES,
  "studio",
  "studioEditor",
  "studioSections",
  "studioTailor",
  "studioDownload",
  "jobForm",
  "onboarding",
  "accountMenu",
  "lint",
  "fileChecks",
  "matchCheck",
  "workProfile",
  "formats",
] as const satisfies readonly Namespace[];
