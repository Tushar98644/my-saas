import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { GuestJob } from "@/lib/api/types";
import { EN, EN_FORMAT, inStudio } from "../testing";
import { fitText, GuestJobs, postedText } from "./guest-jobs";
import type { GuestJobsData } from "./use-guest-jobs";

const t = EN.studio.review.guestJobs;
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const NOW = Date.UTC(2026, 11, 17, 12);
const DAY = 24 * 60 * 60 * 1_000;

const job = (overrides: Partial<GuestJob> = {}): GuestJob => ({
  id: "j1",
  company: "Acme",
  title: "Backend Engineer",
  location: "Berlin, Germany",
  remote: false,
  postedAt: NOW - 3 * DAY,
  url: "https://job-boards.greenhouse.io/acme/jobs/1",
  label: "strong",
  found: 4,
  asked: 5,
  reason: "You have TypeScript and Go.",
  ...overrides,
});

const data = (jobs: GuestJob[], more: Partial<GuestJobsData> = {}): GuestJobsData => ({
  jobs,
  matching: 37,
  widened: false,
  at: NOW,
  ...more,
});

const render = (value: GuestJobsData | null) =>
  text(
    renderToStaticMarkup(inStudio(<GuestJobs data={value} onSee={() => {}} onSave={() => {}} />)),
  );

describe("fitText", () => {
  it("counts the post's skills on the resume, else gives the ranking's own reason", () => {
    expect(fitText(job(), t, EN_FORMAT)).toBe("Your resume has 4 of the 5 skills this post names");
    expect(fitText(job({ found: 0, asked: 0 }), t, EN_FORMAT)).toBe("You have TypeScript and Go.");
  });
});

describe("postedText", () => {
  it("says how long ago, then the date", () => {
    expect(postedText(NOW, NOW, t, EN_FORMAT)).toBe("Posted today");
    expect(postedText(NOW - DAY, NOW, t, EN_FORMAT)).toBe("Posted yesterday");
    expect(postedText(NOW - 3 * DAY, NOW, t, EN_FORMAT)).toBe("Posted 3 days ago");
    expect(postedText(Date.UTC(2026, 9, 2, 12), NOW, t, EN_FORMAT)).toBe("Posted Oct 2");
  });
});

describe("GuestJobs", () => {
  it("shows a job the server sent without its link as a title, with the way to unlock apply links", () => {
    const html = renderToStaticMarkup(
      inStudio(<GuestJobs data={data([job({ url: "" })])} onSee={() => {}} onSave={() => {}} />),
    );
    expect(html).not.toContain('target="_blank"');
    expect(html).toContain('href="/pricing"');
    expect(text(html)).toContain("Unlock apply links — from $12");
    expect(render(data([job()]))).not.toContain("Unlock apply links");
  });

  it("lists the real jobs with company, place, date, fit and a link to the post", () => {
    const html = renderToStaticMarkup(
      inStudio(
        <GuestJobs
          data={data([job(), job({ id: "j2", remote: true, location: "", label: null })])}
          onSee={() => {}}
          onSave={() => {}}
        />,
      ),
    );
    const words = text(html);
    expect(words).toContain("Jobs that fit this resume");
    expect(words).toContain("Acme · Berlin, Germany · Posted 3 days ago");
    expect(words).toContain("Strong match");
    expect(words).toContain("Acme · Remote · Posted 3 days ago");
    expect(words).toContain("See all 37 matches and swipe them");
    expect(html).toContain('href="https://job-boards.greenhouse.io/acme/jobs/1"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });

  it("says when the jobs come from anywhere", () => {
    expect(render(data([job()], { widened: true }))).toContain(t.widened);
  });

  it("says plainly when nothing fits, and still offers to save", () => {
    const words = render(data([], { matching: 0 }));
    expect(words).toContain(t.none);
    expect(words).toContain("Save my resume");
    expect(words).not.toContain("See all");
  });

  it("shows a loading line until the answer comes", () => {
    expect(render(null)).toContain(t.loading);
  });
});
