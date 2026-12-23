import type { z } from "zod";
import { hasProTools } from "@/config/plans";
import type { Db } from "@/db/client";
import type { RowsOf } from "@/db/together";
import type { settingsPart } from "@/features/account/lib/settings";
import type { SessionUser } from "@/features/auth/lib/types";
import { workProfileOf } from "@/features/eligibility/lib/records";
import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { trackJobsViewed } from "@/lib/analytics/retention";
import type { Write } from "@/lib/api/after-response";
import { limitPerMinute } from "@/lib/api/limits";
import { DEFAULT_FILTERS, JOB_PAGE_SIZE, type JobMatchesResponse } from "../types";
import type { JobMatchesRequestSchema } from "../read/validation";
import { freeMatchesLeft } from "./free-matches";
import { jobLangsFor } from "./job-langs";
import { titleReads, type KnownAccount } from "./known";
import { pinsForJobs } from "./map";
import type { Beside } from "./match-cache";
import { readStoredCounts } from "./match-index";
import { lockJobs } from "./paywall";
import { profileHash, rankJobs } from "./rank";
import { personTitles } from "./semantic";

// A person's ranked matches, as POST /api/jobs/matches answers them and POST /api/start brings them with the page's lists.
// What a plan may see is decided here, for both.

export type MatchesAsk = z.output<typeof JobMatchesRequestSchema>;

// How often one account may ask, whichever route it asks.
export const matchesLimit = (userId: string): Response | null =>
  limitPerMinute(`jobs:user:${userId}`, 30);

// With fewer matches than this, the answer says how many the same search finds anywhere.
const WIDER_BELOW = 200;

export const askedTitles = (data: MatchesAsk): string[] =>
  personTitles({ title: data.lookingFor?.title ?? "" }, data.profile);

type Account = {
  user: SessionUser;
  rows: KnownAccount & {
    settings: RowsOf<{ settings: ReturnType<typeof settingsPart> }>["settings"];
    // The asked titles' vectors (titleReads); left out, they weren't asked for and the ranking reads them itself.
    titles?: { id: number; code: string | null }[];
  };
};

type Options = Account & {
  data: MatchesAsk;
  locale: Locale;
  now: number;
  // Whether the person sees them now, so they are logged as seen.
  shown: boolean;
  defer: (write: Write) => void;
  beside?: Beside;
};

// `sent`: to call once the answer really goes out.
export async function answerMatches(
  db: Db,
  { user, rows, data, locale, now, shown, defer, beside }: Options,
): Promise<{ answer: Omit<JobMatchesResponse, "ok">; sent: () => void }> {
  const free = !hasProTools(user.plan);
  const view = free ? "matches" : data.view;
  if (rows.titles) titleReads(askedTitles(data)).note(rows.titles);
  const counts = await readStoredCounts(db);
  const lookingFor = data.lookingFor;
  const copy = { words: await loadMessages(locale, "matchReasons"), locale };
  // Free sees 5 cards a day: a job passed today still counts, so passing never shows more.
  const day = free ? freeMatchesLeft(rows.passes, data.deviceTimeZone, now) : null;
  const ids =
    view === "matches"
      ? { requestId: crypto.randomUUID(), resumeHash: profileHash(data.profile) }
      : null;
  const seen = shown ? ids : null;
  const ranking = {
    userId: user.id,
    view,
    profile: data.profile,
    filters: free ? { ...DEFAULT_FILTERS, remote: lookingFor?.remote ?? false } : data.filters,
    page: free ? 1 : data.page,
    workProfile: free ? null : workProfileOf(rows.settings[0] ?? null).profile,
    lookingFor,
    deviceTimeZone: data.deviceTimeZone,
    now,
    free,
    cache: true,
    counts,
    known: rows,
    defer,
    langs: jobLangsFor(lookingFor?.langs, locale),
    copy,
  };
  const ranked = await rankJobs(db, {
    ...ranking,
    beside,
    ...(seen && { log: { ...seen, limit: day?.left ?? JOB_PAGE_SIZE } }),
  });
  const few = !free && view === "matches" && ranked.matching < WIDER_BELOW && lookingFor;
  const wider =
    few && few.place !== "anywhere"
      ? await rankJobs(db, {
          ...ranking,
          lookingFor: { ...few, place: "anywhere" },
          countOnly: true,
          // Keeping it would cost a statement.
          cache: false,
        })
      : null;
  const jobs = ranked.jobs.slice(0, day?.left);
  return {
    answer: {
      ...ranked,
      // Free sees each job without its apply link (src/features/jobs/lib/match/paywall.ts).
      jobs: free ? lockJobs(jobs) : jobs,
      ...(free
        ? { locked: true, pins: pinsForJobs(jobs), passedToday: day?.passedToday ?? 0 }
        : {}),
      ...(wider ? { anywhere: wider.matching } : {}),
      requestId: ids?.requestId ?? null,
      resumeHash: ids?.resumeHash ?? null,
    },
    // The funnel's last step: matches the person was shown, the first page only.
    sent: () => {
      if (seen && (free || data.page === 1))
        trackJobsViewed(user.id, { jobs: jobs.length, locked: free });
    },
  };
}
