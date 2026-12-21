import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { FeedbackRequestSchema } from "@/features/feedback/lib/validation";
import { rebuildMatchIndex } from "@/features/jobs/lib/feed/match-index";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { absoluteUrl } from "@/lib/seo/urls";
import { TEST_ASSETS } from "@/lean/assets";
import * as signalsRoute from "./route";
import { isWaitlistEmail, WAITLIST_TAG, waitlistRequest } from "./waitlist";

// unstable_cache needs Next's server; here every call reads the database.
vi.mock("@/features/jobs/lib/feed/public-cache", () => ({
  cachedForDay: <Args extends unknown[], Result>(
    _name: string,
    load: (...args: Args) => Promise<Result>,
  ) => load,
}));

const DAY = 24 * 60 * 60 * 1_000;
const POST_TEXT = "Build streaming pipelines in Rust and Kafka.";

async function seed() {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "acme" },
    [
      {
        externalId: "1",
        company: "Acme",
        title: "Data Engineer",
        location: "Berlin, Germany",
        remote: false,
        employmentType: "full_time",
        postedAt: Date.now() - DAY,
        validThrough: null,
        url: "https://job-boards.greenhouse.io/acme/jobs/1",
        text: POST_TEXT,
      },
    ],
    Date.now(),
    { snapshot: true },
  );
  // Search postings are built with the match index (packs.ts buildWords), once a day in production.
  await rebuildMatchIndex(db, Date.now());
}

// The page from its route handler, with the built asset names next.config.ts inlines at build time.
async function render(lang = "en") {
  const before = process.env.LEAN_ASSETS;
  process.env.LEAN_ASSETS = JSON.stringify(TEST_ASSETS);
  try {
    const response = await signalsRoute.GET(new Request("http://localhost/"), {
      params: Promise.resolve({ lang }),
    });
    return await response.text();
  } finally {
    if (before === undefined) delete process.env.LEAN_ASSETS;
    else process.env.LEAN_ASSETS = before;
  }
}

describe("the hiring signals page", () => {
  beforeEach(resetDb);

  it("has its own title, description and canonical, and is kept a day", async () => {
    const html = await render();
    expect(html).toContain(
      "<title>Hiring signals: which companies are hiring for a role · Otto Sensei</title>",
    );
    expect(/<meta name=description content="([^"]*)"/.exec(html)?.[1]).toMatch(
      /in the last 30 days.*through Otto Jobs\.$/,
    );
    expect(html).toContain(`<link rel=canonical href=${absoluteUrl("/hiring-signals")}>`);
    expect(signalsRoute.dynamic).toBe("force-static");
    expect(signalsRoute.revalidate).toBe(86400);
  });

  it("shows live counts for the sample searches, crediting the source and linking the careers page", async () => {
    await seed();
    const html = await render();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Search: “data engineer”");
    expect(html).toContain("Search: “rust”");
    expect(html).toContain("Search: “product designer”");
    expect(html.match(/<table/g)).toHaveLength(2);
    expect(html).toMatch(
      /<a href=https:\/\/job-boards\.greenhouse\.io\/acme rel=noopener target=_blank><span class=sr>Acme careers page <\/span>via Greenhouse<\/a>/,
    );
    expect(html).toContain("No company posted a matching opening in the last 30 days.");
    expect(html).not.toContain(POST_TEXT);
    expect(html).not.toContain("jobs/1");
    expect(html).not.toContain("utm_");
  });

  it("explains the connector with the live address and offers the waitlist", async () => {
    const html = await render();
    expect(html).toMatch(/<code[^>]*>https?:\/\/[^<]+\/api\/mcp<\/code>/);
    expect(html).toContain("claude mcp add --transport http otto-jobs ");
    expect(html).toContain("Use companies_hiring.");
    expect(html).toContain("up to 15 companies");
    expect(html).toContain("type=email");
    expect(html).toContain("Join the waitlist");
    expect(html).toContain("href=/privacy>");
    expect(html).not.toMatch(/ATS score|beat the ATS|guarantee/i);
  });

  it("reads in German, crediting the source in German too", async () => {
    await seed();
    const html = await render("de");
    expect(html).toContain("Sieh, wer einstellt");
    expect(html).toContain("Auf die Warteliste");
    expect(html).toContain("Karriereseite von Acme </span>über Greenhouse</a>");
  });
});

describe("the hiring signals waitlist", () => {
  it("sends a tagged idea the feedback endpoint accepts", () => {
    const body = waitlistRequest({
      email: " founder@startup.io ",
      features: ["alerts", "csv"],
      note: "Data tooling for platform teams",
      pagePath: "/de/hiring-signals",
    });
    const parsed = FeedbackRequestSchema.parse(body);
    expect(parsed).toEqual({
      kind: "idea",
      pagePath: "/de/hiring-signals",
      message: `${WAITLIST_TAG}\nemail: founder@startup.io\nwants: alerts, csv\nnote: Data tooling for platform teams`,
    });
    expect(
      waitlistRequest({ email: "a@b.co", features: [], note: " ", pagePath: "/" }).message,
    ).toBe(`${WAITLIST_TAG}\nemail: a@b.co\nwants: none picked\nnote: -`);
  });

  it("takes only something shaped like an email address", () => {
    expect(isWaitlistEmail("name@company.com")).toBe(true);
    expect(isWaitlistEmail("name@company")).toBe(false);
    expect(isWaitlistEmail("not an email")).toBe(false);
    expect(isWaitlistEmail(`${"a".repeat(250)}@b.co`)).toBe(false);
  });
});
