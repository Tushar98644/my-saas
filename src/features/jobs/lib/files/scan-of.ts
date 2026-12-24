import { decodePay, payCodeOf } from "@/features/jobs/lib/facts/pay";
import { boardOfId, hash32 } from "@/features/jobs/lib/store/codes";
import { hotFacts, saysHybrid, type PackJob } from "@/features/jobs/lib/store/packs";
import { emptyScan, type ScanData } from "./format";
import { repeatGroups } from "./repeats";

// Apart from the export: one job's page builds a scan of one row and loads nothing else of it.
function dictionary() {
  const index = new Map<string, number>();
  const list: string[] = [];
  return {
    list,
    of(text: string) {
      let at = index.get(text);
      if (at === undefined) {
        at = list.length;
        list.push(text);
        index.set(text, at);
      }
      return at;
    },
  };
}

export function scanOf(jobs: readonly PackJob[]): ScanData {
  const n = jobs.length;
  const company = dictionary();
  const places = dictionary();
  const location = dictionary();
  company.of("");
  places.of("");
  location.of("");
  const skillCount = jobs.reduce((sum, job) => sum + job.skills.length, 0);
  const data = emptyScan(n, skillCount);
  data.dicts = { company: company.list, places: places.list, location: location.list };
  let at = 0;
  jobs.forEach((job, i) => {
    data.id[i] = job.id;
    data.board[i] = boardOfId(job.id);
    data.posted[i] = Math.min(job.posted, job.seen);
    data.facts[i] = hotFacts(job);
    data.occ[i] = job.occ;
    data.city[i] = job.city;
    data.grp[i] = job.grp;
    data.urlHash[i] = job.url ? hash32(job.url) : 0;
    data.company[i] = company.of(job.company);
    data.places[i] = places.of(job.oplaces || job.places);
    data.location[i] = location.of(job.city === 0 || saysHybrid(job.location) ? job.location : "");
    data.skillAt[i] = at;
    for (const sid of job.skills) data.skills[at++] = sid;
    const pay = decodePay(job.pay);
    if (pay) {
      data.payMin[i] = pay.min;
      data.payMax[i] = pay.max;
      data.payCode[i] = payCodeOf(pay);
    }
  });
  data.skillAt[n] = at;
  if (jobs.some((job) => job.title)) data.rep = repeatGroups(jobs);
  return data;
}
