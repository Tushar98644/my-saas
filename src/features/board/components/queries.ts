import { queryOptions, type QueryClient } from "@tanstack/react-query";
import type { ReadyName } from "@/features/board/lib/ready";
import { readShownPost } from "@/features/jobs/lib/feed/read-post";
import { apiJson, apiJsonOrNull, askBoard, askCompany } from "./ask";
import {
  EMPTY_QUERY,
  queryParams,
  type BoardBestResponse,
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
export const SHARED = { staleTime: 10 * MINUTE, gcTime: 10 * MINUTE } as const;
const OWN = { staleTime: 10 * MINUTE } as const;

// ?fixture=1 pages answer from the sample jobs, in development only.
export const sample = (fixture: boolean) => fixture && process.env.NODE_ENV !== "production";
export const fixtures = () => import("./dev-fixture");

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
export async function corrected(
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
export const searchQuery = (query: BoardQuery, correct: boolean, fixture: boolean) =>
  queryOptions({
    queryKey: ["board", "search", queryParams(query), { correct, fixture }] as const,
    queryFn: async ({ signal }): Promise<Search> => {
      const ask = async (asked: BoardQuery) =>
        sample(fixture)
          ? (await fixtures()).devBoard(asked)
          : askBoard<BoardResponse>("board", queryParams(asked), signal);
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
type Pay = { q: string; where: string; pay: SalariesResponse };
export const payQuery = (q: string, where: string, fixture: boolean) =>
  queryOptions({
    queryKey: ["board", "pay", q, where, { fixture }] as const,
    queryFn: async ({ signal }): Promise<Pay> => {
      if (sample(fixture)) return { q, where, pay: (await fixtures()).devSalaries(q) };
      const params = new URLSearchParams({
        ...(q ? { q: q.toLowerCase() } : {}),
        ...(where ? { where: where.toLowerCase() } : {}),
      }).toString();
      return { q, where, pay: await askBoard<SalariesResponse>("salaries", params, signal) };
    },
    staleTime: Infinity,
  });

// One company's summary; null when there is no such company.
export const companyQuery = (slug: string, fixture = false) =>
  queryOptions({
    queryKey: ["board", "company", slug, { fixture }] as const,
    queryFn: async ({ signal }) =>
      sample(fixture)
        ? ((await fixtures()).devCompany(slug) ?? null)
        : askCompany<CompanyDetail>(slug, signal),
    ...SHARED,
  });

// One job on its own; null when it is gone.
export const jobQuery = (id: string, fixture: boolean) =>
  queryOptions({
    queryKey: ["board", "job", id, { fixture }] as const,
    queryFn: async ({ signal }): Promise<BoardJob | null> => {
      if (sample(fixture))
        return (await fixtures()).devBoard(EMPTY_QUERY).jobs.find((job) => job.id === id) ?? null;
      return (await apiJsonOrNull<{ job: BoardJob }>(of("/api/board", id), signal))?.job ?? null;
    },
    ...SHARED,
  });

// Others like a job, and its company's other openings.
export const moreQuery = (id: string, fixture: boolean) =>
  queryOptions({
    queryKey: ["board", "more", id, { fixture }] as const,
    queryFn: async ({ signal }) =>
      sample(fixture)
        ? (await fixtures()).devMore(id)
        : apiJson<BoardMore>(of("/api/board", id, "/more"), signal),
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

export const foundersQuery = (userId: string, slug: string, fixture: boolean) =>
  queryOptions({
    queryKey: ["board-founders", userId, slug, { fixture }] as const,
    queryFn: async ({ signal }): Promise<CompanyFounders> => {
      if (sample(fixture)) return (await fixtures()).devFounders();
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

export const fitQuery = (userId: string, ids: string) =>
  queryOptions({
    queryKey: ["board-fit", userId, "jobs", ids] as const,
    queryFn: async ({ client, signal }) => {
      const answer = await apiJson<BoardFitResponse>(
        `/api/board/fit?ids=${ids}&tz=${zone()}`,
        signal,
      );
      noteAbout(client, userId, answer);
      return answer;
    },
    ...OWN,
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
