"use client";

// Under an open job: others like it and the company's other openings.
import { useEffect, useState } from "react";
import e from "./jobs.module.css";
import { Logo } from "./logo";
import { BOARD_PATHS, useBoardHref } from "./site-nav";
import type { BoardJob, BoardMore } from "./types";
import { fmt } from "@/i18n/fmt";
import { useBoardWords } from "./words";

const kept = new Map<string, BoardMore>();
// A quick look through the list asks for nothing.
const SETTLE_MS = 450;

async function load(id: string, fixture: boolean): Promise<BoardMore> {
  if (fixture && process.env.NODE_ENV !== "production") {
    const { devMore } = await import("./dev-fixture");
    return devMore(id);
  }
  const res = await fetch(`/api/board/${encodeURIComponent(id)}/more`);
  if (!res.ok) throw new Error(`more ${res.status}`);
  return (await res.json()) as BoardMore;
}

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
    <section className={e.others}>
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
  const [got, setGot] = useState<{ id: string; more: BoardMore } | null>(null);
  const more = kept.get(job.id) ?? (got?.id === job.id ? got.more : null);
  useEffect(() => {
    if (kept.has(job.id)) return;
    let live = true;
    const wait = window.setTimeout(() => {
      load(job.id, fixture).then(
        (answer) => {
          kept.set(job.id, answer);
          if (live) setGot({ id: job.id, more: answer });
        },
        // Nothing to offer: the job itself still reads fine without these.
        () => null,
      );
    }, SETTLE_MS);
    return () => {
      live = false;
      window.clearTimeout(wait);
    };
  }, [job.id, fixture]);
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
