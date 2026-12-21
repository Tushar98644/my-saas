"use client";

// Under an open job: others like it and the company's other openings.
import { useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { Logo } from "../logo";
import { BOARD_PATHS, useBoardHref } from "../links";
import { moreQuery } from "../queries";
import type { BoardJob } from "../types";
import { useSettledValue } from "../use-settled";
import { fmt } from "@/i18n/fmt";
import { useBoardWords } from "../words";

// A quick look through the list asks for nothing.
const SETTLE_MS = 450;

function Jobs({
  title,
  jobs,
  fixture,
  onOpen,
}: {
  title: string;
  jobs: BoardJob[];
  fixture: boolean;
  onOpen?: (job: BoardJob) => void;
}) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  if (!jobs.length) return null;
  return (
    <section className="[&_a]:flex [&_a]:min-h-14 [&_a]:items-center [&_a]:gap-3 [&_a]:rounded-[10px] [&_a]:px-2 [&_a]:py-1.75 [&_a]:text-inherit [&_a:hover]:bg-[#f4f7fc] [&_a>:first-child]:size-9 [&_a>:first-child]:rounded-[9px] [&_a>span:last-child]:min-w-0 [&_b]:block [&_b]:truncate [&_b]:text-[14px] [&_b]:font-medium [&_h3]:text-[15px] [&_h3]:font-semibold [&_small]:block [&_small]:truncate [&_small]:text-[13.5px] [&_small]:text-[#52525b] [&_ul]:-mx-2 [&_ul]:mt-1.5 [&_ul]:mb-0 [&_ul]:list-none [&_ul]:p-0">
      <h3>{title}</h3>
      <ul>
        {jobs.map((job) => (
          <li key={job.id}>
            <a
              href={linkTo(BOARD_PATHS.jobs, fixture, { job: job.id })}
              onClick={(event) => {
                if (!onOpen || event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                onOpen(job);
              }}
            >
              <Logo company={job.company} src={job.logo} />
              <span>
                <b>{job.title}</b>
                <small>
                  {[
                    job.company,
                    job.place,
                    job.pay ? words.pay(job.pay) : null,
                    words.ago(job.postedAt),
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function JobMore({
  job,
  fixture,
  onOpen,
}: {
  job: BoardJob;
  fixture: boolean;
  onOpen?: (job: BoardJob) => void;
}) {
  const t = useBoardWords().t.panel;
  const settled = useSettledValue(job.id, SETTLE_MS, null);
  // The job reads fine without these, so a failure shows nothing.
  const { data: more } = useQuery(
    { ...moreQuery(job.id, fixture), enabled: settled === job.id },
    useAppQueryClient(),
  );
  if (!more) return null;
  return (
    <>
      <Jobs title={t.similar} jobs={more.similar} fixture={fixture} onOpen={onOpen} />
      <Jobs
        title={fmt(t.moreAt, { company: job.company })}
        jobs={more.company}
        fixture={fixture}
        onOpen={onOpen}
      />
    </>
  );
}
