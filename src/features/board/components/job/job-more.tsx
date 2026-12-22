"use client";

// Under an open job: others like it and the company's other openings.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useAppQueryClient } from "@/lib/queries/client";
import { Logo } from "../ui/logo";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { moreQuery, postQuery } from "../data/queries";
import { asksPost, type BoardJob } from "../data/types";
import { useSettledValue } from "../search/use-settled";
import { useViewer } from "../search/use-viewer";
import { fmt } from "@/i18n/fmt";
import { useBoardWords } from "../ui/words";

// Asked once the person has moved in the panel and its end stays this near for a moment: a quick look, or a job read
// from its top, asks for nothing. A panel too short to scroll still hears the wheel, a swipe and the keys.
const MOVES = ["scroll", "wheel", "touchmove", "keydown"] as const;
const NEAR = "120px";
const SETTLE_MS = 450;

function Jobs({
  title,
  jobs,
  onOpen,
}: {
  title: string;
  jobs: BoardJob[];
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
              href={linkTo(BOARD_PATHS.jobs, { job: job.id })}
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

export function JobMore({ job, onOpen }: { job: BoardJob; onOpen?: (job: BoardJob) => void }) {
  const t = useBoardWords().t.panel;
  const client = useAppQueryClient();
  const { user, loading, pro } = useViewer();
  // FullPost asks for it; until the post is in, the panel is short and its end always near.
  const { isPending } = useQuery(
    { ...postQuery(job.id, user ? { id: user.id, pro } : null), enabled: false },
    client,
  );
  const reading = loading || (isPending && asksPost(job, !!user));
  const end = useRef<HTMLDivElement>(null);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    // The whole panel, its buttons and tabs too: a short job has nothing below them that takes the keys.
    const panel = end.current?.closest("aside");
    if (!panel || moved) return;
    const note = () => setMoved(true);
    // A scroll doesn't bubble, so it is heard on its way down.
    for (const move of MOVES) panel.addEventListener(move, note, { capture: true, passive: true });
    return () => {
      for (const move of MOVES) panel.removeEventListener(move, note, { capture: true });
    };
  }, [moved]);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (reading || !moved || !end.current) return;
    // The panel scrolls by itself, and a margin counts only around the box named here.
    const watch = new IntersectionObserver(
      (entries) => setNear(entries.at(-1)?.isIntersecting ?? false),
      { root: end.current.parentElement, rootMargin: NEAR },
    );
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [reading, moved]);
  const settled = useSettledValue(near, SETTLE_MS, false);
  // The job reads fine without these, so a failure shows nothing.
  const { data: more } = useQuery({ ...moreQuery(job.id), enabled: settled }, client);
  return (
    <>
      {/* Takes no room: the margin gives back the panel's gap. */}
      <div ref={end} className="-mt-4" aria-hidden />
      {more ? (
        <>
          <Jobs title={t.similar} jobs={more.similar} onOpen={onOpen} />
          <Jobs
            title={fmt(t.moreAt, { company: job.company })}
            jobs={more.company}
            onOpen={onOpen}
          />
        </>
      ) : null}
    </>
  );
}
