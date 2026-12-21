import { z } from "zod";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import { calmCase, withoutPeople } from "./contacts";
import { eachItem, FeedShapeError, joinLocation, nullishString, type RawJob } from "./shared";

// SeasonalJobs.dol.gov (US Department of Labor): every open seasonal job whose employer also asked for H-2A (farm) or
// H-2B (other) visa workers, one zip of JSON a day and kind, offered to job sites. The files hold the employer's,
// agent's and lawyer's names, phones and e-mails: none is read. The jo file is not read either: its jobs have no
// public page until they are accepted, and then they are in h2a (docs/job-sources.md, 2026-12-20).

export const SEASONAL_KINDS = ["h2a", "h2b"] as const;
export type SeasonalKind = (typeof SEASONAL_KINDS)[number];

export const seasonalUrl = (kind: SeasonalKind, day: string) =>
  new URL(`https://api.seasonaljobs.dol.gov/datahub-search/sjCaseData/zip/${kind}/${day}`);

const amount = z.union([z.number(), z.string()]).nullish();
const CASE = /^H-\d{3}-\d{5}-\d{6}$/;
const Farm = z.object({
  caseNumber: z.string().regex(CASE),
  empBusinessName: nullishString,
  empTradeName: nullishString,
  dateAcceptanceLtrIssued: nullishString,
  clearanceOrder: z.object({
    jobTitle: nullishString,
    jobDuties: nullishString,
    jobAddReqinfo: nullishString,
    jobBeginDate: nullishString,
    jobEndDate: nullishString,
    jobHoursTotal: amount,
    jobWrksNeeded: amount,
    jobMinexpmonths: amount,
    jobWageOffer: amount,
    jobWagePer: nullishString,
    jobCity: nullishString,
    jobState: nullishString,
  }),
});
const Other = z.object({
  caseNumber: z.string().regex(CASE),
  empBusinessName: nullishString,
  empTradeName: nullishString,
  dateAcceptanceLtrIssued: nullishString,
  tempneedJobtitle: nullishString,
  tempneedStart: nullishString,
  tempneedEnd: nullishString,
  tempneedWkrPos: amount,
  jobDuties: nullishString,
  jobMinspecialreq: nullishString,
  jobMinexpmonths: amount,
  jobHoursTotal: amount,
  wageFrom: amount,
  wageTo: amount,
  wagePer: nullishString,
  jobCity: nullishString,
  jobState: nullishString,
  recIsLodging: amount,
});

type Job = {
  id: string;
  company: string | null | undefined;
  accepted: string | null | undefined;
  title: string | null | undefined;
  city: string | null | undefined;
  state: string | null | undefined;
  duties: string | null | undefined;
  needs: string | null | undefined;
  start: string | null | undefined;
  end: string | null | undefined;
  hours: unknown;
  workers: unknown;
  months: unknown;
  wage: unknown;
  wageTo: unknown;
  per: string | null | undefined;
  housing: boolean;
  visa: "H-2A" | "H-2B";
};

const given = (value: string | null | undefined) => {
  const text = (value ?? "").trim();
  return /^(?:n\/?a|none|null|-)?\.?$/i.test(text) ? "" : text;
};
const count = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};
// "15-Feb-2027" as "15 Feb 2027".
const day = (value: string | null | undefined) =>
  /^\d{1,2}-[A-Z][a-z]{2}-\d{4}$/.test(value ?? "") ? value!.replaceAll("-", " ") : "";

function rawOf(job: Job): RawJob[] {
  const title = calmCase(given(job.title));
  const company = calmCase(given(job.company));
  if (!title || !company) return [];
  const [from, to] = [count(job.wage), count(job.wageTo)];
  const [hours, workers, months] = [count(job.hours), count(job.workers), count(job.months)];
  const per = given(job.per).toLowerCase();
  const money = (value: number) => `$${value.toFixed(2)}`;
  const lines = [
    withoutPeople(given(job.duties)),
    withoutPeople(given(job.needs)),
    [
      from && per
        ? `Pay: ${money(from)}${to && to !== from ? ` to ${money(to)}` : ""} per ${per}`
        : "",
      day(job.start) ? `Start: ${day(job.start)}` : "",
      day(job.end) ? `End: ${day(job.end)}` : "",
      hours ? `Hours a week: ${hours}` : "",
      workers ? `Workers needed: ${workers}` : "",
      months ? `Experience: ${months} months` : "",
      job.housing ? "Housing is offered" : "",
      `The employer also applied for ${job.visa} visa workers for this job`,
    ]
      .filter(Boolean)
      .join("\n"),
  ];
  return [
    {
      externalId: job.id,
      company,
      title,
      location: joinLocation([
        [calmCase(given(job.city)), given(job.state)].filter(Boolean).join(", "),
        "United States",
      ]),
      remote: false,
      employmentType: "temporary",
      postedAt: toTime(job.accepted),
      validThrough: null,
      url: `https://seasonaljobs.dol.gov/jobs/${job.id}`,
      text: lines.filter(Boolean).join("\n\n"),
      // One figure is the wage the employer offers, not a floor: the Department's own page shows it as the pay.
      pay: payFromFields({ min: from, max: to ?? from, currency: "USD", period: per }),
    },
  ];
}

export function parseSeasonalJobs(kind: SeasonalKind, data: unknown): RawJob[] {
  if (!Array.isArray(data) || data.length === 0) throw new FeedShapeError("seasonaljobs");
  if (kind === "h2a")
    return eachItem(data, Farm).flatMap(({ clearanceOrder: order, ...job }) =>
      rawOf({
        id: job.caseNumber,
        company: given(job.empTradeName) || job.empBusinessName,
        accepted: job.dateAcceptanceLtrIssued,
        title: order.jobTitle,
        city: order.jobCity,
        state: order.jobState,
        duties: order.jobDuties,
        needs: order.jobAddReqinfo,
        start: order.jobBeginDate,
        end: order.jobEndDate,
        hours: order.jobHoursTotal,
        workers: order.jobWrksNeeded,
        months: order.jobMinexpmonths,
        wage: order.jobWageOffer,
        wageTo: null,
        per: order.jobWagePer,
        housing: false,
        visa: "H-2A",
      }),
    );
  return eachItem(data, Other).flatMap((job) =>
    rawOf({
      id: job.caseNumber,
      company: given(job.empTradeName) || job.empBusinessName,
      accepted: job.dateAcceptanceLtrIssued,
      title: job.tempneedJobtitle,
      city: job.jobCity,
      state: job.jobState,
      duties: job.jobDuties,
      needs: job.jobMinspecialreq,
      start: job.tempneedStart,
      end: job.tempneedEnd,
      hours: job.jobHoursTotal,
      workers: job.tempneedWkrPos,
      months: job.jobMinexpmonths,
      wage: job.wageFrom,
      wageTo: job.wageTo,
      per: job.wagePer,
      housing: Number(job.recIsLodging) === 1,
      visa: "H-2B",
    }),
  );
}
