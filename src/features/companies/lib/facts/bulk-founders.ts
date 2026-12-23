import { fill, rank } from "./bulk";
import { registrable } from "./domain";
import { parseHtml } from "./html";
import type { Fetcher } from "./refresh";
import { aboutPages, isCompanySite, siteFounders } from "./site";
import { applyRemovals } from "./store";
import type { FactsRecord, Removals } from "./types";

// The founders pass (docs/job-files.md "Company details"): founders from the companies' own websites, for every
// company whose website is known but was not read since the reader (site.ts) learned more. It asks for nothing else, so
// hundreds of sites are read side by side, each one still a request a second, and all of them fit in half an hour.
// The refresh reads them again in its own time.

// Sites read before this day were read by an older reader.
const READER = Date.UTC(2026, 11, 23);
const WORKERS = 150;

export async function foundersPass(options: {
  // In the order to read them: startups first, then the most open jobs.
  companies: readonly { slug: string; name: string }[];
  state: Map<string, FactsRecord>;
  removals: Removals;
  fetcher: Fetcher;
  deadline: number;
  log?: (line: string) => void;
}): Promise<{ read: number; found: number; left: number }> {
  const { state, removals, fetcher, log = () => {} } = options;
  applyRemovals(state, removals);
  // A site read by this pass is noted under "founders", so the next run goes on with the others.
  const due = options.companies.filter(({ slug }) => {
    const record = state.get(slug);
    // Or a website the first pass found by name, which no refresh has read.
    const unread = record && (record.at < READER || rank(record.sources.website ?? "") > 0);
    return unread && record.domain && !record.sources.founders;
  });
  let [next, read, found] = [0, 0, 0];
  const readOne = async ({ slug, name }: { slug: string; name: string }) => {
    const record = state.get(slug)!;
    const home = await fetcher.page(record.about.website ?? `https://${record.domain}`);
    const doc = parseHtml(home.body);
    record.sources.founders = home.url.href;
    // Another company's site now, or a website found by name alone that doesn't say whose it is.
    if (registrable(home.url.hostname) !== record.domain) return;
    if (rank(record.sources.website ?? "") > 0 && !isCompanySite(doc, name)) return;
    const docs = [{ url: home.url.href, doc }];
    for (const url of aboutPages(doc, home.url))
      try {
        const page = await fetcher.page(url);
        if (registrable(page.url.hostname) === record.domain)
          docs.push({ url: page.url.href, doc: parseHtml(page.body) });
      } catch {
        // The other pages may still name them.
      }
    read++;
    const founders = siteFounders(docs, name);
    if (founders.length > 0) found++;
    // The company's own words first, then who was known before.
    const before = record.founders;
    record.founders = [];
    for (const { url, ...founder } of founders)
      fill(record, { item: url, about: {}, founders: [founder] });
    for (const founder of before)
      fill(record, {
        item: record.sources[`founder:${founder.name}`] ?? "",
        about: {},
        founders: [founder],
      });
  };
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      while (next < due.length && Date.now() < options.deadline) {
        const company = due[next++]!;
        // A site that didn't answer is tried again by the next run.
        await readOne(company).catch(() => {});
        if (next % 1_000 === 0) log(`founders: ${next} of ${due.length} websites`);
      }
    }),
  );
  applyRemovals(state, removals);
  return { read, found, left: due.length - next };
}
