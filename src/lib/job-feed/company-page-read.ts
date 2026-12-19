import { cache } from "react";
import { log } from "@/lib/log";
import {
  readLetter,
  readSystemCompanies,
  type DirectoryCompany,
  type ListedSystem,
  type SystemCompanies,
} from "./company-directory";
import { deployedCompanyPage, deployedDirectory } from "./company-page-files";
import type { CompanyPageData } from "./company-pages";
import { isSlug } from "./public-pages";

// A company page's facts and the company directory, from this deployment's files (company-page-files.ts): no
// database read and no cache write per view. A company new since the deploy has no page until the next one: null,
// the route's 404. A failed read (or a deployment built without the files) throws, so the CDN never keeps an empty
// page or a 404 from it.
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

export const companyLetter = (letter: string): Promise<DirectoryCompany[]> =>
  filesRead("jobs.company_letter_failed", async () =>
    readLetter(await deployedDirectory(), letter),
  );

// The most a system's list shows; every company is in the A to Z directory too.
const SYSTEM_LIST_LIMIT = 200;

export const systemCompanies = (system: ListedSystem): Promise<SystemCompanies> =>
  filesRead("jobs.system_companies_failed", async () =>
    readSystemCompanies(await deployedDirectory(), system, SYSTEM_LIST_LIMIT),
  );
