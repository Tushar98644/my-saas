import { cache } from "react";
import { liveCompanyPages } from "@/features/jobs/lib/files/company-pages";
import { log } from "@/lib/log";
import {
  readLetter,
  readSystemCompanies,
  type DirectoryCompany,
  type ListedSystem,
  type SystemCompanies,
} from "./company-directory";
import { deployedCompanyPage, deployedDirectory, type DirectoryRow } from "./company-page-files";
import type { CompanyPageData } from "./company-pages";
import { isSlug } from "./public-pages";

// A failed read throws, so the CDN never keeps an empty page or a 404 from it.
async function filesRead<T>(event: string, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    log.warn(event, {}, error);
    throw new Error("public job pages: the read failed", { cause: error });
  }
}

export const companyPage = cache(async (slug: string): Promise<CompanyPageData | null> =>
  isSlug(slug) ? filesRead("jobs.company_failed", () => deployedCompanyPage(slug)) : null,
);

async function listed(): Promise<DirectoryRow[]> {
  const [rows, live] = await Promise.all([deployedDirectory(), liveCompanyPages()]);
  return live ? rows.filter(({ slug }) => live.has(slug)) : rows;
}

export const companyLetter = (letter: string): Promise<DirectoryCompany[]> =>
  filesRead("jobs.company_letter_failed", async () => readLetter(await listed(), letter));

const SYSTEM_LIST_LIMIT = 200;

export const systemCompanies = (system: ListedSystem): Promise<SystemCompanies> =>
  filesRead("jobs.system_companies_failed", async () =>
    readSystemCompanies(await listed(), system, SYSTEM_LIST_LIMIT),
  );
