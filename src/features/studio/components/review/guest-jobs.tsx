"use client";

import { ArrowUpRight, CloudUpload, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { useFormat, useMessages } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import type { GuestJob } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { DAY_MS } from "@/lib/time";
import { countText } from "../count";
import type { GuestJobsData } from "./use-guest-jobs";
import { UnlockApply } from "@/features/jobs/components/unlock-apply";

type Words = Messages["studio"]["review"]["guestJobs"];

export function postedText(postedAt: number, now: number, t: Words, format: Format): string {
  const day = (time: number) => {
    const date = new Date(time);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  };
  const days = Math.round((day(now) - day(postedAt)) / DAY_MS);
  if (days <= 0) return t.postedToday;
  if (days === 1) return t.postedYesterday;
  if (days < 30) return countText(format, t.postedDaysAgo, days);
  const sameYear = new Date(postedAt).getFullYear() === new Date(now).getFullYear();
  const date = format.date(postedAt, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return fmt(t.postedOn, { date });
}

// The ranking's own facts: the post's skills found on the resume, else its reason line. Never a made-up score.
export function fitText(job: GuestJob, t: Words, format: Format): string {
  if (job.asked > 0) return countText(format, t.skills, job.asked, { found: job.found });
  return job.reason;
}

function placeText(job: GuestJob, t: Words): string {
  const place = job.location.trim();
  if (!job.remote || /\bremote\b/i.test(place)) return place;
  return place ? `${t.remote} · ${place}` : t.remote;
}

const LABEL_TONE = { strong: "text-pass-ink", good: "text-ink", stretch: "text-subtle" } as const;

function JobRow({ job, now, t }: { job: GuestJob; now: number; t: Words }) {
  const format = useFormat();
  const meta = [job.company, placeText(job, t), postedText(job.postedAt, now, t, format)].filter(
    Boolean,
  );
  return (
    <li className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
      {/* Signed out, the server sends no apply link (src/features/jobs/lib/feed/paywall.ts) but where a source's terms ask. */}
      {job.url ? (
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="group inline-flex items-start gap-1 text-sm/6 font-medium text-ink hover:underline"
        >
          <span className="min-w-0">{job.title}</span>
          <ArrowUpRight className="mt-1 size-3.5 shrink-0 text-subtle" aria-hidden />
          <span className="sr-only">{t.opensPost}</span>
        </a>
      ) : (
        <span className="text-sm/6 font-medium text-ink">{job.title}</span>
      )}
      <p className="text-sm/6 text-pretty text-muted">{meta.join(" · ")}</p>
      <p className="font-mono text-xs/5 text-subtle">
        {job.label ? (
          <span className={cn("font-medium", LABEL_TONE[job.label])}>
            {t.labels[job.label]}
            {" · "}
          </span>
        ) : null}
        {fitText(job, t, format)}
      </p>
    </li>
  );
}

// Signed out, right after the upload: the first real matches, then the sign-up that keeps them.
export function GuestJobs({
  data,
  onSee,
  onSave,
}: {
  data: GuestJobsData | null;
  onSee: () => void;
  onSave: () => void;
}) {
  const t = useMessages("studio").review.guestJobs;
  const save = useMessages("studio").review.guestSave;
  const format = useFormat();
  const empty = data !== null && data.jobs.length === 0;
  return (
    <section
      aria-labelledby="guest-jobs-title"
      aria-busy={data === null}
      className="flex flex-col gap-4 rounded-xl bg-surface p-4"
    >
      <div className="min-w-0">
        <h2 id="guest-jobs-title" className="text-lg/7 font-semibold text-ink">
          {t.title}
        </h2>
        <p className="text-sm/6 text-pretty text-muted" aria-live="polite">
          {data === null ? t.loading : empty ? t.none : data.widened ? t.widened : t.lead}
        </p>
      </div>
      {data && !empty ? (
        <ul className="flex flex-col divide-y divide-border">
          {data.jobs.map((job) => (
            <JobRow key={job.id} job={job} now={data.at} t={t} />
          ))}
        </ul>
      ) : null}
      {data && !empty ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-start gap-2">
            <p className="text-sm/6 text-pretty text-muted">{t.note}</p>
            {data.jobs.some((job) => !job.url) ? <UnlockApply t={t} /> : null}
          </div>
          <Button onClick={onSee} className="self-start sm:shrink-0 sm:self-auto">
            <Layers />
            {countText(format, t.see, data.matching)}
          </Button>
        </div>
      ) : empty ? (
        <Button onClick={onSave} className="self-start">
          <CloudUpload />
          {save.button}
        </Button>
      ) : null}
    </section>
  );
}
