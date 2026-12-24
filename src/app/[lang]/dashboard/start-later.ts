import "server-only";
import { z } from "zod";
import { hasProTools } from "@/config/plans";
import { getDb } from "@/db/client";
import type { RowsOf } from "@/db/together";
import { tabFromLocation } from "@/features/account/components/page/account-tab-state";
import type { AccountId } from "@/features/auth/lib/session";
import type { AccountBilling, SessionUser } from "@/features/auth/lib/types";
import { limitAccount } from "@/features/auth/lib/user-route";
import { billingMode } from "@/features/billing/lib/mode";
import { billingHistory } from "@/features/billing/lib/history";
import { FACTS_MAX, factsLimit, jobFacts } from "@/features/board/lib/facts";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { postsOf } from "@/features/extension/lib/posts";
import { openingMatchesRequest } from "@/features/jobs/components/match-request";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { jobRun } from "@/features/jobs/lib/files/read";
import {
  answerMatches,
  askedTitles,
  matchesLimit,
  type MatchesAsk,
} from "@/features/jobs/lib/match/answer";
import { linksBeside } from "@/features/jobs/lib/match/daily-jobs";
import { rankingReads, titleReads } from "@/features/jobs/lib/match/known";
import { JobMatchesRequestSchema } from "@/features/jobs/lib/read/validation";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { JOB_PAGE_SIZE } from "@/features/jobs/lib/types";
import { defaultResumeOf, defaultResumePart } from "@/features/notifications/lib/weekly-jobs";
import type { Locale } from "@/i18n/config";
import { afterResponse, type Write } from "@/lib/api/after-response";
import type { LaterFacts, LaterHistory, LaterMatches, StartLater } from "@/lib/api/seeds";
import { log } from "@/lib/log";
import type { StartRows } from "./account-rows";

// These count against the limits of the routes they stand in for, so a plan gets no extra here.

// A cold server takes seconds to read the job files; giving up sooner makes the page ask twice.
const LATER_MS = 10_000;
const HISTORY_MS = 1_500;

export const LaterSchema = z.object({
  jobs: z.unknown().optional(),
  facts: z.boolean().catch(false),
});

type Question = { raw: string; data: MatchesAsk };
export type LaterPlan = {
  page: "home" | "jobs" | "applications" | "application" | "account";
  matches: Question | "first" | null;
  facts: boolean;
  history: boolean;
};

const PAGES: Record<string, LaterPlan["page"]> = {
  "/dashboard": "home",
  "/dashboard/jobs": "jobs",
  "/dashboard/applications": "applications",
  "/dashboard/account": "account",
};

function questionOf(asked: unknown): Question | null {
  const { data } = JobMatchesRequestSchema.safeParse(asked);
  // The browser compares the words it sent, so they go back as they came.
  return data?.view === "matches" && data.page === 1 ? { raw: JSON.stringify(asked), data } : null;
}

export function laterPlan(
  path: string,
  search: string,
  application: string | undefined,
  { jobs, facts }: z.output<typeof LaterSchema>,
): LaterPlan | null {
  const page = PAGES[path] ?? (application ? "application" : null);
  if (!page) return null;
  if (page === "account") {
    const history = billingMode() !== "disabled" && tabFromLocation(search, "") === "plan";
    return history ? { page, matches: null, facts: false, history } : null;
  }
  const opening = (page === "home" || page === "jobs") && !new URLSearchParams(search).has("page");
  const matches = !opening || !jobs ? null : jobs === true ? "first" : questionOf(jobs);
  const wanted = facts && (page === "jobs" ? matches !== null : page !== "home");
  return matches || wanted ? { page, matches, facts: wanted, history: false } : null;
}

const askedOf = (plan: LaterPlan | null): Question | null =>
  plan?.matches && plan.matches !== "first" ? plan.matches : null;

const rankingParts = (id: AccountId, plan: LaterPlan | null) => {
  const question = askedOf(plan);
  return {
    ...rankingReads(id),
    ...titleReads(question ? askedTitles(question.data) : []).parts,
    ...(plan?.matches === "first" && { resume: defaultResumePart(id) }),
  };
};
type RankingRows = RowsOf<ReturnType<typeof rankingParts>>;
// Must come before startReads: that one names a part "resumes", which hides the table after it.
export const laterReads = (id: AccountId, plan: LaterPlan | null) =>
  plan?.matches ? rankingParts(id, plan) : {};

export function readRunFor(plan: LaterPlan | null): void {
  if ((plan?.matches || plan?.facts) && jobFilesOn()) void jobRun().catch(() => undefined);
}

type Opened = {
  user: SessionUser;
  billing: AccountBilling;
  refused: boolean;
  rows: StartRows & Partial<RankingRows>;
  timeZone: string;
  locale: Locale;
  now: number;
};

function firstQuestion({ rows, timeZone, now }: Opened): Question | null {
  const resume = defaultResumeOf(rows.resume ?? []);
  const work = workProfileOf(rows.settings[0] ?? null);
  const body = openingMatchesRequest(resume, work, now, undefined, timeZone);
  return body && questionOf(JSON.parse(JSON.stringify(body)));
}

async function matchesOf(
  plan: LaterPlan,
  opened: Opened,
  late: () => boolean,
): Promise<LaterMatches | null> {
  const { user, rows, locale, now } = opened;
  const { saved, passes, kept, titles } = rows;
  const question = plan.matches === "first" ? firstQuestion(opened) : askedOf(plan);
  if (!question || !saved || !passes || !kept) return null;
  if (limitAccount(user.id) || matchesLimit(user.id)) return null;
  const links = hasProTools(user.plan) ? linksBeside(user.id, JOB_PAGE_SIZE, now) : null;
  const writes: Write[] = [];
  const shown = plan.page === "jobs";
  const { answer, sent } = await answerMatches(await getDb(), {
    user,
    rows: { saved, passes, kept, settings: rows.settings, ...(askedOf(plan) && { titles }) },
    data: question.data,
    locale,
    now,
    shown,
    defer: (write) => writes.push(write),
    beside: links?.beside,
  });
  if (late()) return null;
  // Pro's answer has the apply links, so it is counted before it goes out.
  if (links) {
    for (const write of writes) await write();
    if (!links.allowed()) return null;
  } else await afterResponse(writes);
  sent();
  return { asked: question.raw, shown, answer: { ok: true, ...answer } };
}

function factsAskOf(
  plan: LaterPlan,
  rows: StartRows,
  matches: LaterMatches | null,
): LaterFacts["asked"] {
  const ids: (string | null)[] = [];
  const companies: (string | undefined)[] = [];
  if (plan.page === "jobs") {
    for (const { id, company } of matches?.answer.jobs ?? []) {
      ids.push(id);
      companies.push(company);
    }
  } else if (plan.page === "application") companies.push(rows.found[0]?.company);
  else {
    ids.push(...[...rows.applications, ...rows.savedJobs].map(({ jobId }) => jobId));
    companies.push(
      ...rows.applications.map(({ company }) => company),
      ...rows.savedJobs.map(({ job }) => job?.company),
      ...postsOf(rows).map(({ company }) => company),
    );
  }
  const some = (list: readonly (string | null | undefined)[]) =>
    [...new Set(list.filter((item): item is string => Boolean(item)))].slice(0, FACTS_MAX);
  return {
    ids: some(ids.filter((id) => id && listingIdOf(id) !== null)),
    companies: some(companies),
  };
}

async function factsOf(
  plan: LaterPlan,
  { user, rows }: Opened,
  matches: LaterMatches | null,
): Promise<LaterFacts | null> {
  const asked = factsAskOf(plan, rows, matches);
  if (asked.ids.length + asked.companies.length === 0) return null;
  if (limitAccount(user.id) || factsLimit(user.id)) return null;
  return { asked, ...(await jobFacts(await getDb(), asked.ids, asked.companies)) };
}

async function historyOf({ user, billing, refused, now }: Opened): Promise<LaterHistory | null> {
  if (refused || limitAccount(user.id)) return null;
  return { ok: true, history: await billingHistory(user, now, billing) };
}

export async function startLater(
  plan: LaterPlan,
  opened: Opened,
  waitMs = plan.history ? HISTORY_MS : LATER_MS,
): Promise<StartLater> {
  let late = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const over = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      late = true;
      resolve(null);
    }, waitMs);
  });
  const noAnswer = (error: unknown) => {
    log.warn("start.later_failed", {}, error);
    return null;
  };
  const inTime = <T>(work: Promise<T | null>) => Promise.race([work.catch(noAnswer), over]);
  const matching = plan.matches
    ? matchesOf(plan, opened, () => late).catch(noAnswer)
    : Promise.resolve(null);
  const facts = plan.facts
    ? matching.then((matches) => (late ? null : factsOf(plan, opened, matches)))
    : Promise.resolve(null);
  const paid = plan.history ? historyOf(opened) : Promise.resolve(null);
  const answer = await Promise.all([inTime(matching), inTime(facts), inTime(paid)]);
  clearTimeout(timer);
  return { matches: answer[0], facts: answer[1], history: answer[2] };
}
