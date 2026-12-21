import { readJsonFile } from "@/features/jobs/lib/files/format";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { keptPrivateFile, keptPublicFile } from "@/features/jobs/lib/files/read";
import { log } from "@/lib/log";
import {
  companyRemoved,
  factKeys,
  factShard,
  keptFounders,
  parseRemovals,
  REMOVALS_KEY,
} from "./store";
import type { CompanyAbout, Founder } from "./types";

// The site's reads of company details. The removal list is asked on every read (kept a minute per instance): without
// it, or with one that can't be read, nothing is shown.

export type CompanyDetails = { about: CompanyAbout | null; founders: Founder[] };
const NOTHING: CompanyDetails = { about: null, founders: [] };

export async function companyDetails(slug: string): Promise<CompanyDetails> {
  if (!jobFilesOn()) return NOTHING;
  try {
    const shard = factShard(slug);
    const [list, about, founders] = await Promise.all([
      keptPrivateFile(REMOVALS_KEY, 60_000),
      keptPublicFile(factKeys.about(shard)),
      keptPrivateFile(factKeys.founders(shard)),
    ]);
    // No read key on this server: the removal list can't be checked.
    if (list === undefined || founders === undefined) return NOTHING;
    const removals = parseRemovals(list);
    if (companyRemoved(removals, slug)) return NOTHING;
    const abouts = about ? readJsonFile<Record<string, CompanyAbout>>(about) : {};
    const people = founders ? readJsonFile<Record<string, Founder[]>>(founders) : {};
    return {
      about: Object.hasOwn(abouts, slug) ? abouts[slug]! : null,
      founders: Object.hasOwn(people, slug) ? keptFounders(removals, slug, people[slug]!) : [],
    };
  } catch (error) {
    // Details are an extra: the company page works without them.
    log.warn("company_facts.read_failed", {}, error);
    return NOTHING;
  }
}
