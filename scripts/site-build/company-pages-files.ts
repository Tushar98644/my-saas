// Copies the company page shards (company_page_shards) into generated/company-pages before `next build`
// (package.json "build"), so the deployment serves every company page, the A to Z directory and the hiring-system
// lists from its own files with no database read per view (src/features/jobs/lib/companies/company-page-files.ts). One read of
// ~5 to 10 MB a deploy. No database URL (a local build) or a preview build writes empty shards, and those pages
// answer 500 there; a missing or empty table (the first deploy, as the migrations run after the build) reads the
// old public_company_pages rows once. Any other failed read fails the build, so the live deployment stays.
import path from "node:path";
import { openDb } from "@/db/client";
import { COMPANY_PAGE_FILES } from "@/features/jobs/lib/companies/company-page-files";
import { exportCompanyPages } from "@/features/jobs/lib/companies/company-page-shards";
import { egressLine } from "@/features/jobs/lib/store/egress";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { companyPagesFromFiles } from "@/features/jobs/lib/files/company-pages";

async function main() {
  const started = Date.now();
  const dir = path.join(process.cwd(), COMPANY_PAGE_FILES);
  const hasUrl = Boolean(process.env.POSTGRES_URL?.trim() || process.env.DATABASE_URL?.trim());
  const preview = Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== "production";
  if (!hasUrl || preview)
    console.log(
      `company pages: ${preview ? `a ${process.env.VERCEL_ENV} build` : "no database URL"}, so no company pages.`,
    );
  // JOBS_FROM_FILES: the run's private company page files in R2 (needs the R2 read key on the build).
  const files = jobFilesOn() && !preview;
  const meta = await exportCompanyPages(
    hasUrl && !preview && !files ? openDb(1) : null,
    dir,
    files ? companyPagesFromFiles : null,
  );
  console.log(
    `company pages: ${meta.companies} companies (built ${meta.builtAt ?? "never"}) in ` +
      `${Math.round((Date.now() - started) / 100) / 10}s; ${egressLine()}.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : null;
  const message =
    (error instanceof Error ? error.message : String(error)).split("\nparams:")[0] ?? "";
  console.error(`company pages: ${cause?.message || message.slice(0, 300)}`);
  process.exit(1);
});
