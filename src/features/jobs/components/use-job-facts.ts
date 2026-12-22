"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fmt } from "@/i18n/format";
import { moneyText } from "@/features/board/components/ui/format";
import { request } from "@/lib/api/account";
// Types only: the module itself reads the job board and stays on the server.
import type { JobFacts, JobFactsResponse } from "@/features/board/lib/facts";
import { useAppQueryClient } from "@/lib/queries/client";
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
  const { data = NOTHING, isPending } = useQuery(
    {
      queryKey: ["job-facts", wanted, names],
      queryFn: () => readFacts(wanted, names),
      enabled: wanted.length + names.length > 0,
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
