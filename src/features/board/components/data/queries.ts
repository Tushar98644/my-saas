import { queryOptions, type QueryClient } from "@tanstack/react-query";
import type { MeResponse } from "@/lib/api/types";
import { askMeWith } from "@/features/account/components/use-me";
import { accountApi } from "@/lib/api/account";
import {
  readItem,
  readJsonItem,
  removeItem,
  writeItem,
  writeJsonItem,
} from "@/lib/browser-storage";
import { FIT_KEY, queryKeys } from "@/lib/queries/keys";
import { savedJobsQuery } from "@/lib/queries/options";
import type { ReadyName } from "@/features/board/lib/ready";
import { readShownPost } from "@/features/jobs/lib/read/read-post";
import { apiJson, apiJsonOrNull, askBoard, askCompany } from "./ask";
import {
  EMPTY_QUERY,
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

// What belongs to a person carries their id in its key, and signing out empties the client.

const MINUTE = 60_000;
const SHARED_MS = 6 * 60 * MINUTE;
export const SHARED = { staleTime: SHARED_MS, gcTime: SHARED_MS } as const;
const OWN = { staleTime: 10 * MINUTE } as const;

const of = (path: string, id: string, rest = "") => `${path}/${encodeURIComponent(id)}${rest}`;

export type Search = {
  query: BoardQuery;
  data: BoardResponse;
  instead: string | null;
};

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

// One search, the last the board's address stood for: a reload shows it at once.
const SEARCH_KEY = "otto.search.1";
type KeptSearch = { asked: string; at: number; answer: Search };
export function keptSearch(asked: string): Search | undefined {
  const kept = readJsonItem(SEARCH_KEY, "session") as KeptSearch | null;
  return kept?.asked === asked && Date.now() - kept.at < SHARED_MS ? kept.answer : undefined;
}
export const keepSearch = (asked: string, answer: Search, at: number) =>
  writeJsonItem(SEARCH_KEY, { asked, at, answer } satisfies KeptSearch, "session");

export const answerQuery = <T>(name: ReadyName, params: string) =>
  queryOptions({
    queryKey: ["board", name, params] as const,
    queryFn: ({ signal }) => askBoard<T>(name, params, signal),
    ...SHARED,
  });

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

export const companyQuery = (slug: string) =>
  queryOptions({
    queryKey: ["board", "company", slug] as const,
    queryFn: ({ signal }) => askCompany<CompanyDetail>(slug, signal),
    ...SHARED,
  });

type SeenCompany = Pick<CompanyDetail, "name" | "logo">;
const seenKey = (slug: string) => ["board", "company-seen", slug] as const;
export const seenCompany = (client: QueryClient, slug: string) =>
  client.getQueryData<SeenCompany>(seenKey(slug));
type Press = Pick<MouseEvent, "type" | "button" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey"> & {
  pointerType?: string;
};
// A company link's props: its view's two questions are asked as the mouse goes down, or at a tap.
export function nearCompany(client: QueryClient, of: string, seen: SeenCompany) {
  const ask = (press: Press) => {
    const { button, ctrlKey, metaKey, shiftKey, altKey } = press;
    if (!of || button !== 0 || ctrlKey || metaKey || shiftKey || altKey) return;
    if (press.type !== "click" && press.pointerType !== "mouse") return;
    // Only where the view takes this page's place (lean/app/switch.ts): a full load asks anew.
    if (!("lightGo" in globalThis)) return;
    const slug = of.toLowerCase();
    client.setQueryData(seenKey(slug), seen);
    void client.prefetchQuery(companyQuery(slug));
    void client.prefetchQuery(searchQuery({ ...EMPTY_QUERY, company: slug }, false));
  };
  return { onPointerDown: ask, onClick: ask };
}

export const jobQuery = (id: string) =>
  queryOptions({
    queryKey: ["board", "job", id] as const,
    queryFn: async ({ signal }) =>
      (await apiJsonOrNull<{ job: BoardJob }>(of("/api/board", id), signal))?.job ?? null,
    ...SHARED,
  });

export const moreQuery = (id: string) =>
  queryOptions({
    queryKey: ["board", "more", id] as const,
    queryFn: ({ signal }) => apiJson<BoardMore>(of("/api/board", id, "/more"), signal),
    ...SHARED,
  });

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

export type FitAbout = { hasResume: boolean; locked: boolean };
export const fitAboutKey = (userId: string) => ["board-fit", userId, "about"] as const;
// Whose last fit answer on this device found a resume. A "no" isn't kept: they may have added one since.
const RESUME_KEY = "otto.has-resume.1";
export const hadResume = (userId: string) => readItem(RESUME_KEY) === userId;
export const forgetResume = () => removeItem(RESUME_KEY);
function noteAbout(client: QueryClient, userId: string, { hasResume, locked }: FitAbout) {
  client.setQueryData<FitAbout>(fitAboutKey(userId), { hasResume, locked });
  if (hasResume) writeItem(RESUME_KEY, userId);
  else forgetResume();
}

const zone = () => encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC");

const fitPath = (ids: string) =>
  `/api/board/fit?ids=${ids}&tz=${zone()}${company ? `&founders=${company}` : ""}`;

// One request for both: useMe asks it in place of /api/me, and fitQuery takes its half from here.
let joint: { ids: string; fit: Promise<BoardFitResponse | null> } | null = null;
// Null while the jobs are on their way: what is asked about them waits for that.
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
const KEPT_MS = 5 * MINUTE;
type KeptFit = { userId: string; ids: string; at: number; answer: BoardFitResponse };
function keptFit(userId: string, ids: string): KeptFit | null {
  const kept = readJsonItem(FIT_KEY, "session") as KeptFit | null;
  const age = kept ? Date.now() - kept.at : -1;
  return kept?.userId === userId && kept.ids === ids && age >= 0 && age < KEPT_MS ? kept : null;
}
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
