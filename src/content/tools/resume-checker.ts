import { formatBytes } from "@/components/ui/file-check";
import { ANON_LIMITS, UPLOAD_LIMITS } from "@/config/plans";
import { type Format } from "@/i18n/intl";
import en from "@/i18n/messages/en/resume-checker";
import type { CheckId, CheckResultKey } from "@/features/resume/lib/checks/types";
import type { SeoPage } from "../pages";
import { PRODUCT_PAGES_UPDATED } from "../paths";

export const RESUME_CHECKER_PATH = "/resume-checker";

export const RESUME_CHECKER_PAGE: SeoPage = {
  path: RESUME_CHECKER_PATH,
  title: en.meta.title,
  description: en.meta.description,
  lastModified: PRODUCT_PAGES_UPDATED,
};

// Each file check named by its passing result in file-checks.ts, in the order the report runs them.
export const CHECK_NAMES = {
  "text-layer": "textReadable",
  "contact-email": "emailFound",
  "contact-phone": "phoneFound",
  "contact-in-header": "headerClear",
  sections: "sectionsFound",
  columns: "singleColumn",
  tables: "tablesNone",
  "text-boxes": "textBoxesNone",
  images: "imagesNone",
  icons: "iconsNone",
  dates: "datesConsistent",
  length: "lengthGood",
  bullets: "bulletsGood",
} as const satisfies Record<CheckId, CheckResultKey>;

export const CHECK_IDS = Object.keys(CHECK_NAMES) as CheckId[];

// The numbers the answers quote, all from the plan config.
export function resumeCheckerFaqValues(format: Format): Record<string, string> {
  return {
    checks: format.number(ANON_LIMITS.checksPerDay),
    size: formatBytes(UPLOAD_LIMITS.maxBytes),
    pages: format.number(UPLOAD_LIMITS.maxPages),
  };
}
