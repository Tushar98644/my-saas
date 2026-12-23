"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fmt } from "@/i18n/format";
import { moneyText } from "@/features/board/components/ui/format";
import { request } from "@/lib/api/account";
// Types only: the module itself reads the job board and stays on the server.
import type { JobFacts, JobFactsResponse } from "@/features/board/lib/facts";
import { takeSeed, type LaterFacts } from "@/lib/api/seeds";
import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";
import { useAppQueryClient } from "@/lib/queries/client";
import { FACTS_KEY } from "@/lib/queries/keys";
import type { JobsMessages } from "@/features/dashboard/components/i18n";

// The most ids, and the most companies, one ask takes (api/jobs/facts).
const PER_ASK = 40;
const HOUR = 60 * 60_000;
const NOTHING: JobFactsResponse = { jobs: {}, logos: {} };

const part = (list: readonly string[], at: number) => list.slice(at * PER_ASK, (at + 1) * PER_ASK);

async function readFacts(
  ids: readonly string[],
  companies: readonly string[],
): Promise<JobFactsResponse> {
  const asks = Math.ceil(Math.max(ids.length, companies.length) / PER_ASK);
  const answers = await Promise.all(
    Array.from({ length: asks }, (_, at) => {
      const query = new URLSearchParams([
        ...part(ids, at).map((id) => ["id", id]),
        ...part(companies, at).map((name) => ["company", name]),
      ]);
      return request<JobFactsResponse>(`/api/jobs/facts?${query.toString()}`);
    }),
  );
  return {
    jobs: Object.assign({}, ...answers.map((answer) => answer.jobs)),
    logos: Object.assign({}, ...answers.map((answer) => answer.logos)),
  };
}

// What this tab has learned, kept in it for an hour: the jobs change once a day. Only what isn't here is asked for.
type Known = { at: number; ids: string[]; companies: string[] } & JobFactsResponse;
// Past this many it stays in memory only.
const MAX_KEPT = 1_000;
let known: Known | null = null;

function knownFacts(): Known {
  known ??= readJsonItem(FACTS_KEY, "session") as Known | null;
  const age = known ? Date.now() - known.at : -1;
  if (!known || age < 0 || age >= HOUR)
    known = { at: Date.now(), ids: [], companies: [], jobs: {}, logos: {} };
  return known;
}

function learn(ids: readonly string[], companies: readonly string[], facts: JobFactsResponse) {
  const before = knownFacts();
  known = {
    at: before.at,
    ids: [...new Set([...before.ids, ...ids])],
    companies: [...new Set([...before.companies, ...companies])],
    jobs: { ...before.jobs, ...facts.jobs },
    logos: { ...before.logos, ...facts.logos },
  };
  if (known.ids.length + known.companies.length <= MAX_KEPT)
    writeJsonItem(FACTS_KEY, known, "session");
}

function missing(ids: readonly string[], companies: readonly string[]) {
  const have = knownFacts();
  const [jobs, names] = [new Set(have.ids), new Set(have.companies)];
  return {
    ids: ids.filter((id) => !jobs.has(id)),
    companies: companies.filter((name) => !names.has(name)),
  };
}

const covers = (ids: readonly string[], companies: readonly string[]): boolean => {
  const left = missing(ids, companies);
  return left.ids.length + left.companies.length === 0;
};

// POST /api/start brings the opened page's facts (app/[lang]/dashboard/start-later.ts): every list waits for them.
let given: Promise<void> = Promise.resolve();

async function factsFor(
  ids: readonly string[],
  companies: readonly string[],
): Promise<JobFactsResponse> {
  const seed = covers(ids, companies) ? null : takeSeed("laterFacts");
  if (seed)
    given = seed.then((answer) => {
      const facts = answer as LaterFacts | null;
      if (facts) learn(facts.asked.ids, facts.asked.companies, facts);
    });
  await given;
  const left = missing(ids, companies);
  if (left.ids.length + left.companies.length > 0)
    learn(left.ids, left.companies, await readFacts(left.ids, left.companies));
  const { jobs, logos } = knownFacts();
  return { jobs, logos };
}

const sorted = (list: readonly string[]) => [...new Set(list.filter(Boolean))].sort();

// Pay, workplace and company logos for the jobs on screen. A card shows without them and fills in when they come.
export function useJobFacts(
  ids: readonly string[],
  companies: readonly string[],
): {
  factsOf: (id: string | null) => JobFacts | null;
  logoOf: (company: string) => string | null;
  ready: boolean;
} {
  const client = useAppQueryClient();
  const wanted = sorted(ids);
  const names = sorted(companies);
  const some = wanted.length + names.length > 0;
  const { data = NOTHING, isPending } = useQuery(
    {
      queryKey: ["job-facts", wanted, names],
      queryFn: () => factsFor(wanted, names),
      initialData: () => (some && covers(wanted, names) ? knownFacts() : undefined),
      initialDataUpdatedAt: () => knownFacts().at,
      enabled: some,
      staleTime: HOUR,
      placeholderData: keepPreviousData,
    },
    client,
  );
  return {
    factsOf: (id) => (id ? (data.jobs[id] ?? null) : null),
    logoOf: (company) => data.logos[company] ?? null,
    ready: !isPending,
  };
}

// "$120k–150k", "₹80k a month": the pay as the post gives it.
export function payLine(pay: JobFacts["pay"], { cards }: JobsMessages): string | null {
  if (!pay) return null;
  const text = pay.from ? fmt(cards.from, { pay: moneyText(pay) }) : moneyText(pay);
  switch (pay.period) {
    case "month":
      return fmt(cards.perMonth, { pay: text });
    case "week":
      return fmt(cards.perWeek, { pay: text });
    case "day":
      return fmt(cards.perDay, { pay: text });
    case "hour":
      return fmt(cards.perHour, { pay: text });
    default:
      return text;
  }
}
