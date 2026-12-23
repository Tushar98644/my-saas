import { queryOptions, type QueryClient } from "@tanstack/react-query";
import type { MeResponse } from "@/lib/api/types";
import { askMeWith } from "@/features/account/components/use-me";
import { accountApi } from "@/lib/api/account";
import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";
import { FIT_KEY, queryKeys } from "@/lib/queries/keys";
import { savedJobsQuery } from "@/lib/queries/options";
import type { ReadyName } from "@/features/board/lib/ready";
import { readShownPost } from "@/features/jobs/lib/read/read-post";
import { apiJson, apiJsonOrNull, askBoard, askCompany } from "./ask";
import {
  queryParams,
  type BoardBestResponse,
  type BoardFitAndMe,
  type BoardFitResponse,
  type BoardJob,
  type BoardMore,
  type BoardQuery,
  type BoardResponse,
  type CompanyDetail,
  type CompanyFounders,
  type SalariesResponse,
} from "./types";

// The questions the board's pages ask, in the app's one query client (src/lib/queries/client.ts): the same question
// is asked once however many places show it, dropped when nobody waits for it any more, and asked once more after a
// lost connection. What belongs to a person carries their id in its key, and signing out empties the client.

const MINUTE = 60_000;
// The jobs change once a day.
const SHARED_MS = 6 * 60 * MINUTE;
export const SHARED = { staleTime: SHARED_MS, gcTime: SHARED_MS } as const;
const OWN = { staleTime: 10 * MINUTE } as const;

// The path of one job's or company's own answers.
const of = (path: string, id: string, rest = "") => `${path}/${encodeURIComponent(id)}${rest}`;

export type Search = {
  // The words and filters these jobs are for: the corrected ones when the asked ones found nothing.
  query: BoardQuery;
  data: BoardResponse;
  // The words as asked, when `query` holds their corrected spelling.
  instead: string | null;
};

// A search that found nothing and reads as misspelled: the corrected one and its jobs. Null when there is no better
// spelling, or the person asked for these words as they are (`exact`).
async function corrected(
  query: BoardQuery,
  data: BoardResponse,
  exact: string | null,
  ask: (query: BoardQuery) => Promise<BoardResponse>,
): Promise<{ query: BoardQuery; data: BoardResponse } | null> {
  if (data.total > 0 || !data.didYouMean || query.q === exact) return null;
  const fixed = { ...query, q: data.didYouMean };
  const better = await ask(fixed);
  return better.total > 0 ? { query: fixed, data: better } : null;
}

// correct: a misspelled search with no jobs answers with the corrected one's.
export const searchQuery = (query: BoardQuery, correct: boolean) =>
  queryOptions({
    queryKey: ["board", "search", queryParams(query), { correct }] as const,
    queryFn: async ({ signal }): Promise<Search> => {
      const ask = (asked: BoardQuery) =>
        askBoard<BoardResponse>("board", queryParams(asked), signal);
      const data = await ask(query);
      const fix = correct ? await corrected(query, data, null, ask) : null;
      return fix ? { ...fix, instead: query.q } : { query, data, instead: null };
    },
    ...SHARED,
  });

export const answerQuery = <T>(name: ReadyName, params: string) =>
  queryOptions({
    queryKey: ["board", name, params] as const,
    queryFn: ({ signal }) => askBoard<T>(name, params, signal),
    ...SHARED,
  });

// What a title pays, with the words it was asked with: the last answer stays under its own name while the next loads.
// `full`: every role and country, which only an account gets.
type Pay = { q: string; where: string; pay: SalariesResponse };
function payParams(q: string, where: string, full: boolean): string {
  const params = new URLSearchParams({
    ...(q ? { q: q.toLowerCase() } : {}),
    ...(where ? { where: where.toLowerCase() } : {}),
    ...(full ? { full: "1" } : {}),
  });
  params.sort();
  return params.toString();
}
export const payQuery = (q: string, where: string, full = false) =>
  queryOptions({
    queryKey: ["board", "pay", q, where, full] as const,
    queryFn: async ({ signal }): Promise<Pay> => {
      const asked = payParams(q, where, full);
      const beside = payBeside?.asked === asked ? payBeside.pay : null;
      if (full) {
        payBeside = null;
        askMeWith(null);
      }
      return {
        q,
        where,
        pay:
          (beside && (await beside)) ||
          (await askBoard<SalariesResponse>("salaries", asked, signal)),
      };
    },
    staleTime: Infinity,
  });
// The page's first question about the account brings the full answer along, as it does the jobs' fit (showsFit below).
let payBeside: { asked: string; pay: Promise<SalariesResponse | null> } | null = null;
export function showsPay(q: string, where: string): () => void {
  const asked = payParams(q, where, true);
  askMeWith(() => {
    const answer = apiJson<{ pay: SalariesResponse; me: MeResponse }>(
      `/api/board/salaries?${asked}&me=1`,
    );
    payBeside = { asked, pay: answer.then(({ pay }) => pay).catch(() => null) };
    return answer.then(({ me }) => me);
  });
  return () => askMeWith(null);
}

// One company's summary; null when there is no such company.
export const companyQuery = (slug: string) =>
  queryOptions({
    queryKey: ["board", "company", slug] as const,
    queryFn: ({ signal }) => askCompany<CompanyDetail>(slug, signal),
    ...SHARED,
  });

// One job on its own; null when it is gone.
export const jobQuery = (id: string) =>
  queryOptions({
    queryKey: ["board", "job", id] as const,
    queryFn: async ({ signal }) =>
      (await apiJsonOrNull<{ job: BoardJob }>(of("/api/board", id), signal))?.job ?? null,
    ...SHARED,
  });

// Others like a job, and its company's other openings.
export const moreQuery = (id: string) =>
  queryOptions({
    queryKey: ["board", "more", id] as const,
    queryFn: ({ signal }) => apiJson<BoardMore>(of("/api/board", id, "/more"), signal),
    ...SHARED,
  });

// What a reader may see of a job's post depends on who they are and their plan.
export type Reader = { id: string; pro: boolean } | null;
export const postQuery = (id: string, reader: Reader) =>
  queryOptions({
    queryKey: ["board-post", reader, id] as const,
    queryFn: ({ signal }) => readShownPost(id, reader !== null, signal),
    ...OWN,
  });

export const foundersQuery = (userId: string, slug: string) =>
  queryOptions({
    queryKey: ["board-founders", userId, slug] as const,
    queryFn: async ({ client, signal }): Promise<CompanyFounders> => {
      const known = slug === company ? (await shownFit(client, userId))?.founders : null;
      if (known) return known;
      const path = of("/api/board/companies", slug, "/founders");
      return (await apiJson<{ founders: CompanyFounders }>(path, signal)).founders;
    },
    ...OWN,
  });

// Whether the person has a resume, and whether their plan hides some fits: every answer about fit says so.
export type FitAbout = { hasResume: boolean; locked: boolean };
export const fitAboutKey = (userId: string) => ["board-fit", userId, "about"] as const;
const noteAbout = (client: QueryClient, userId: string, { hasResume, locked }: FitAbout) =>
  client.setQueryData<FitAbout>(fitAboutKey(userId), { hasResume, locked });

// The device's day decides when Free's matches start again, as on the dashboard.
const zone = () => encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC");

const fitPath = (ids: string) =>
  `/api/board/fit?ids=${ids}&tz=${zone()}${company ? `&founders=${company}` : ""}`;

// Who is looking and how the page's jobs fit them, in one request: useMe asks it in place of /api/me, and fitQuery takes
// its half from here.
let joint: { ids: string; fit: Promise<BoardFitResponse | null> } | null = null;
// The jobs whose fit the page shows, and the company whose page it is. Null while the jobs are on their way: a page that
// is one file for every company or city knows them a moment after it opens, and what is asked about them waits for that.
let shown: string | null = "";
let company = "";
const LATE_MS = 2_500;
const waiting: ((ids: string) => void)[] = [];
function whenShown<T>(ask: (ids: string) => T | Promise<T>): Promise<T> {
  if (shown !== null) return Promise.resolve(ask(shown));
  return new Promise((resolve) => {
    let asked = false;
    const once = (ids: string) => {
      if (!asked) resolve(ask(ids));
      asked = true;
    };
    waiting.push(once);
    setTimeout(once, LATE_MS, "");
  });
}
// The last page's fit, for a visitor who comes back to it: as long as the account's own answer is kept (use-me.ts).
const KEPT_MS = 5 * MINUTE;
type KeptFit = { userId: string; ids: string; at: number; answer: BoardFitResponse };
function keptFit(userId: string, ids: string): KeptFit | null {
  const kept = readJsonItem(FIT_KEY, "session") as KeptFit | null;
  const age = kept ? Date.now() - kept.at : -1;
  return kept?.userId === userId && kept.ids === ids && age >= 0 && age < KEPT_MS ? kept : null;
}
// `ids` is what the page opens with; the first question about the account then brings their fit along.
export function showsFit(ids: string | null, of = ""): () => void {
  shown = ids;
  company = of;
  // At once, not a moment later: the page's own question about the fit comes right after this.
  if (ids !== null) for (const ask of waiting.splice(0)) ask(ids);
  const ask = (now: string) => (now ? askMeAndFit(now) : accountApi.me());
  askMeWith(ids === "" ? null : () => whenShown(ask));
  return () => {
    askMeWith(null);
    shown ??= "";
  };
}
// The page's one answer about its jobs, for what comes along with their fit; null on a page that shows none.
const shownFit = (client: QueryClient, userId: string) =>
  whenShown((ids) => (ids ? client.fetchQuery(fitQuery(userId, ids)).catch(() => null) : null));
function askMeAndFit(ids: string): Promise<MeResponse> {
  const answer = apiJson<BoardFitAndMe>(`${fitPath(ids)}&me=1`);
  joint = { ids, fit: answer.then(({ fit }) => fit).catch(() => null) };
  return answer.then(({ me }) => me);
}

export const fitQuery = (userId: string, ids: string) =>
  queryOptions({
    queryKey: ["board-fit", userId, "jobs", ids] as const,
    queryFn: async ({ client, signal }) => {
      const beside = joint?.ids === ids ? joint.fit : null;
      joint = null;
      const answer =
        (beside && (await beside)) || (await apiJson<BoardFitResponse>(fitPath(ids), signal));
      noteAbout(client, userId, answer);
      writeJsonItem(FIT_KEY, { userId, ids, at: Date.now(), answer } satisfies KeptFit, "session");
      return answer;
    },
    ...OWN,
    initialData: () => keptFit(userId, ids)?.answer,
    initialDataUpdatedAt: () => keptFit(userId, ids)?.at,
  });

// The saved jobs' ids, for the bookmarks. The fit's answer names them, so a page that shows fit asks nothing more.
export const savedIdsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.savedJobIds(userId),
    queryFn: async ({ client }): Promise<ReadonlySet<string>> => {
      const fit = await shownFit(client, userId);
      const ids =
        fit?.saved ?? (await client.fetchQuery(savedJobsQuery(userId))).map(({ id }) => id);
      return new Set(ids);
    },
    structuralSharing: false,
    staleTime: 10 * MINUTE,
  });

// search: the board's own words and filters, which narrow it on Pro.
export const bestQuery = (userId: string, page: number, search: string) =>
  queryOptions({
    queryKey: ["board-fit", userId, "best", page, search] as const,
    queryFn: async ({ client, signal }) => {
      const answer = await apiJson<BoardBestResponse>(
        `/api/board/fit?best=1&page=${page}&tz=${zone()}${search ? `&${search}` : ""}`,
        signal,
      );
      noteAbout(client, userId, answer);
      return answer;
    },
    ...OWN,
  });
