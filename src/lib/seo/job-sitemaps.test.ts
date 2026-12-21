import { describe, expect, it } from "vitest";
import type { CompanyEntry } from "@/features/jobs/lib/feed/public-pages";
import { companiesSitemap, urlsetXml, weekOf } from "./job-sitemaps";
import { absoluteUrl } from "./urls";

const at = (iso: string) => Date.parse(iso);

describe("weekOf", () => {
  it("gives the Monday (UTC) that starts the week", () => {
    expect(weekOf(at("2026-12-14T00:00:00Z"))).toBe("2026-12-14"); // Monday
    expect(weekOf(at("2026-12-18T23:59:59Z"))).toBe("2026-12-14"); // Friday
    expect(weekOf(at("2026-12-20T12:00:00Z"))).toBe("2026-12-14"); // Sunday
    expect(weekOf(at("2026-12-21T00:00:00Z"))).toBe("2026-12-21");
    expect(weekOf(at("2027-01-01T08:00:00Z"))).toBe("2026-12-28"); // across a year
  });
});

describe("companiesSitemap", () => {
  it("moves a company's lastmod once a week, not with every new job", async () => {
    const company = (slug: string, newest: number) =>
      ({ slug, jobs: 3, sources: ["greenhouse"], newest }) as unknown as CompanyEntry;
    const entries = await companiesSitemap(
      [company("acme", at("2026-12-17T10:00:00Z")), company("bigco", at("2026-12-11T10:00:00Z"))],
      at("2026-12-18T06:00:00Z"),
    );
    const lastmod = (path: string) =>
      entries.find((entry) => entry.url === absoluteUrl(path))?.lastModified;
    expect(lastmod("/companies")).toBe("2026-12-14");
    expect(lastmod("/companies/acme")).toBe("2026-12-14");
    expect(lastmod("/companies/bigco")).toBe("2026-12-07");
    expect(urlsetXml(entries)).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  });
});
