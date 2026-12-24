import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES } from "@/i18n/config";
import { keptCompanySlugs, keptIn, movedCompanySlugs, worthAPage } from "./kept";

describe("which companies have a page of their own", () => {
  const company = { slug: "a-company-nobody-saw", jobs: 10 };

  it("takes ten open jobs, five for a startup, and a page stays a little longer", () => {
    expect(worthAPage(company)).toBe(true);
    expect(worthAPage({ ...company, jobs: 9 })).toBe(false);
    expect(worthAPage({ ...company, jobs: 8 }, true)).toBe(true);
    expect(worthAPage({ ...company, jobs: 7 }, true)).toBe(false);
    expect(worthAPage({ ...company, jobs: 5, startup: true })).toBe(true);
    expect(worthAPage({ ...company, jobs: 4, startup: true })).toBe(false);
    expect(worthAPage({ ...company, jobs: 3, startup: true }, true)).toBe(true);
  });

  it("leaves out a name that is only a number, and employers known from a country's register alone", () => {
    expect(worthAPage({ slug: "no-258", jobs: 900 })).toBe(false);
    expect(worthAPage({ ...company, jobs: 900, sources: ["mpsv"] })).toBe(false);
    expect(worthAPage({ ...company, jobs: 900, source: "jobtech" }, true)).toBe(false);
    expect(worthAPage({ ...company, sources: ["jobtech", "workday"] })).toBe(true);
    expect(worthAPage({ ...company, sources: ["nhsjobs"] })).toBe(true);
  });

  it("keeps every page Google has shown while it has a job", () => {
    for (const slug of keptCompanySlugs("en")) {
      expect(worthAPage({ slug, jobs: 1, sources: ["mpsv"] })).toBe(true);
      expect(worthAPage({ slug, jobs: 0 })).toBe(false);
    }
  });

  it("gives a file to every address Google asks for in vain", () => {
    for (const locale of ENABLED_LOCALES.filter((locale) => locale !== "en"))
      for (const slug of movedCompanySlugs(locale))
        expect(keptIn(locale, `/companies/${slug}`)).toBe(false);
    expect(movedCompanySlugs("de")).toContain("insmed");
    const kept = new Set(keptCompanySlugs("en"));
    expect(movedCompanySlugs("en")).toContain("bumble");
    expect(movedCompanySlugs("en").filter((slug) => kept.has(slug))).toEqual([]);
  });
});
