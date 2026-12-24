import "server-only";
import type { ExampleLinks } from "@/features/dashboard/components/library/start-more";
import { getLocalize } from "@/i18n/publish";
import { getLocale } from "@/i18n/server";
import { examplesIn } from "@/content/locales/examples";
import { examplePath, SEO_PATHS } from "@/content/paths";

const ROLES = [
  "software-engineer",
  "data-analyst",
  "product-manager",
  "marketing-manager",
  "customer-support",
  "registered-nurse",
  "teacher",
  "accountant",
  "sales-representative",
  "project-manager",
] as const;

// Only names and links: the fifty examples are far too heavy for this page.
export async function exampleLinks(): Promise<ExampleLinks> {
  const [examples, href] = await Promise.all([getLocale().then(examplesIn), getLocalize()]);
  return {
    roles: ROLES.flatMap((slug) => {
      const example = examples.find((entry) => entry.slug === slug);
      return example ? [{ href: href(examplePath(slug)), role: example.role }] : [];
    }),
    all: href(SEO_PATHS.resumeExamples),
    count: examples.length,
  };
}
