import { fmt } from "@/i18n/format";
import en from "@/i18n/messages/en/bullet-checker";
import { PASTED_LINES_MAX } from "@/features/resume/lib/lint/pasted";
import type { SeoPage } from "../pages";
import { PRODUCT_PAGES_UPDATED } from "../paths";

export const BULLET_CHECKER_PATH = "/resume-bullet-checker";

// The free bullet checker, for the sitemap, llms.txt and the footer to pick up once they're wired.
export const BULLET_CHECKER_PAGE: SeoPage = {
  path: BULLET_CHECKER_PATH,
  title: en.meta.title,
  description: fmt(en.meta.description, { max: PASTED_LINES_MAX }),
  lastModified: PRODUCT_PAGES_UPDATED,
};
