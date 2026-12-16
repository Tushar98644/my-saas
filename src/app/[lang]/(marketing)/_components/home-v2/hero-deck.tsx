"use client";

import { type ReactNode, useState } from "react";
import { JobDeck } from "@/components/dashboard/jobs/job-deck";
import { HERO_CTA_ID } from "@/components/site/hero-cta-id";
import { Button } from "@/components/ui/button";
import type { MatchedJob } from "@/lib/job-feed/types";

export type HeroJob = { co: string; title: string; place: string; why: string; strong: boolean };

const HOUR = 60 * 60 * 1000;

// A sample's Tailor is the real first step for a visitor: the hero's Add my resume.
function addResume() {
  document.getElementById(HERO_CTA_ID)?.click();
}
// Tool names read the same in every language.
const SKILLS = [
  { found: ["Figma", "Design systems", "Prototyping", "Maze"], missing: ["Framer"] },
  { found: ["Figma", "Prototyping", "Stripe"], missing: ["Webflow", "Mixpanel"] },
  { found: ["Figma", "Maze"], missing: ["Amplitude", "Hotjar", "SQL"] },
];

function toJob(job: HeroJob, index: number, now: number): MatchedJob {
  const skills = SKILLS[index % SKILLS.length]!;
  return {
    id: `sample-${index + 1}`,
    source: "greenhouse",
    company: job.co,
    title: job.title,
    location: job.place,
    remote: false,
    employmentType: "full_time",
    seniority: "mid",
    postedAt: now - (index * 9 + 3) * HOUR,
    url: "#jobs",
    keywords: skills.found,
    closed: false,
    match: {
      label: job.strong ? "strong" : "good",
      found: skills.found,
      missing: skills.missing,
      reason: job.why,
      notes: [],
      blocked: false,
    },
    saved: false,
    otherPlaces: [],
    morePlaces: 0,
    visa: [],
    position: index + 1,
    history: null,
  } as MatchedJob;
}

// The home page's sample of the real Jobs deck: the same phone and cards, with three made-up jobs.
export function HeroDeck({
  jobs,
  done,
  again,
  side,
}: {
  jobs: HeroJob[];
  done: string;
  again: string;
  // The page's title and lede, beside the phone like the real page's filters card.
  side?: ReactNode;
}) {
  const [round, setRound] = useState(0);
  const [now] = useState(() => Date.now());
  const [list, setList] = useState(() => jobs.map((job, index) => toJob(job, index, now)));
  const noop = () => {};
  return (
    <JobDeck
      key={round}
      embed
      side={side}
      jobs={list}
      now={now}
      free={false}
      userId="sample"
      labels={new Map()}
      tailoringId={null}
      loggingId={null}
      morePages={false}
      onNext={noop}
      onSave={(job) =>
        setList((all) =>
          all.map((item) => (item.id === job.id ? { ...item, saved: !item.saved } : item)),
        )
      }
      onPass={noop}
      onTailor={addResume}
      onOpenTailored={noop}
      onMarkApplied={noop}
      onOpen={noop}
      done={
        <>
          <p className="text-lg/7 font-semibold text-pretty text-ink">{done}</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setList(jobs.map((job, index) => toJob(job, index, now)));
              setRound((value) => value + 1);
            }}
          >
            {again}
          </Button>
        </>
      }
    />
  );
}
