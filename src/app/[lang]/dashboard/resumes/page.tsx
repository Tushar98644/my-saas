import type { ExampleLinks } from "@/features/dashboard/components/library/start-more";
import { ResumesPage } from "@/features/dashboard/components/resumes-page";
import { getLocalize } from "@/i18n/publish";
import { getLocale } from "@/i18n/server";
import { examplesIn } from "@/content/locales/examples";
import { examplePath, SEO_PATHS } from "@/content/paths";
import { pageTitle } from "../page-title";

export const generateMetadata = () => pageTitle("resumes");

// A spread of common jobs; the full list is one link away.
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

// Only the names and links go to the browser: the fifty examples themselves are far too heavy for this page.
async function exampleLinks(): Promise<ExampleLinks> {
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

export default async function Page() {
  return <ResumesPage examples={await exampleLinks()} />;
}
