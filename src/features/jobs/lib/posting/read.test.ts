import { beforeEach, describe, expect, it, vi } from "vitest";
import { ASHBY_BOARD_MAX_BYTES } from "./boards";
import { JobReadError, type JobReadReason } from "./errors";
import { ashbyOrg, greenhouseToken, postingFromHtml, readJob } from "./read";
import {
  ASHBY_BOARD,
  ASHBY_JOB_ID,
  ASHBY_JSON_LD,
  GEM_JOB,
  GEM_JOB_ID,
  GREENHOUSE_JOB,
  htmlPage,
  jsonLdScript,
  LEVER_POSTING,
  LONG_POST,
  personioFeed,
  SUCCESSFACTORS_PAGE,
} from "./test-fixtures";
import { fakeNet } from "./test-network";
import { parseJobLink } from "./url";

vi.mock("node:dns", async (importOriginal) =>
  (await import("./test-network")).dnsMock(await importOriginal()),
);
vi.mock("./transport", async () => (await import("./test-network")).transportMock);

const GREENHOUSE_API = "https://boards-api.greenhouse.io/v1/boards";
const LEVER_ID = "2a55d6c9-c564-443a-be3e-a3851db5a93b";

async function reasonOf(promise: Promise<unknown>): Promise<JobReadReason | null> {
  try {
    await promise;
    return null;
  } catch (error) {
    if (!(error instanceof JobReadError)) throw error;
    return error.reason;
  }
}

const read = (link: string) => readJob(parseJobLink(link));

beforeEach(() => {
  fakeNet.reset();
  for (const host of [
    "boards-api.greenhouse.io",
    "api.lever.co",
    "jobs.ashbyhq.com",
    "api.ashbyhq.com",
    "careers.airbnb.com",
    "stripe.com",
    "jobs.example.com",
    "api.gem.com",
    "acme.jobs.personio.de",
  ]) {
    fakeNet.resolve(host, "93.184.216.34");
  }
});

describe("readJob on job boards", () => {
  it("reads Greenhouse through its API", async () => {
    fakeNet.json(`${GREENHOUSE_API}/gitlab/jobs/8638232002?questions=true`, GREENHOUSE_JOB);
    const posting = await read("https://job-boards.greenhouse.io/gitlab/jobs/8638232002");
    expect(posting).toMatchObject({
      source: "greenhouse",
      title: "AI Transformation Owner, CRO",
      company: "GitLab",
    });
    expect(fakeNet.requests[0]?.headers.accept).toBe("application/json");
  });

  it("says not found for a closed Greenhouse job", async () => {
    fakeNet.json(
      `${GREENHOUSE_API}/gitlab/jobs/1?questions=true`,
      { status: 404, error: "Job not found" },
      404,
    );
    expect(await reasonOf(read("https://boards.greenhouse.io/gitlab/jobs/1"))).toBe("not_found");
  });

  it("reads Lever through its API", async () => {
    fakeNet.json(`https://api.lever.co/v0/postings/spotify/${LEVER_ID}`, LEVER_POSTING);
    const posting = await read(`https://jobs.lever.co/spotify/${LEVER_ID}/apply`);
    expect(posting).toMatchObject({
      source: "lever",
      company: "Spotify",
      location: "New York, NY · Hybrid",
    });
  });

  it("reads Ashby from its job page, and from the posting API when the page has no JSON-LD", async () => {
    const page = `https://jobs.ashbyhq.com/linear/${ASHBY_JOB_ID}`;
    fakeNet.html(
      page,
      htmlPage({ head: jsonLdScript(ASHBY_JSON_LD), body: "<div id=root></div>" }),
    );
    expect(await read(page)).toMatchObject({
      source: "ashby",
      company: "Linear",
      firstPostedAt: Date.UTC(2021, 3, 27),
    });
    expect(fakeNet.urls()).toEqual([page]);

    fakeNet.reset();
    fakeNet.resolve("jobs.ashbyhq.com", "93.184.216.34");
    fakeNet.resolve("api.ashbyhq.com", "93.184.216.34");
    fakeNet.html(page, htmlPage({ body: "<div id=root></div>" }));
    fakeNet.json("https://api.ashbyhq.com/posting-api/job-board/linear", ASHBY_BOARD);
    expect(await read(page)).toMatchObject({ source: "ashby", location: "Remote · Europe" });
    expect(fakeNet.urls()).toEqual([page, "https://api.ashbyhq.com/posting-api/job-board/linear"]);
    expect(ASHBY_BOARD_MAX_BYTES).toBeGreaterThan(14 * 1024 * 1024);
  });

  it("reads a Gem job from its API, which gives the one job, and never its page", async () => {
    const api = `https://api.gem.com/job_board/v0/acme-labs/job_posts/${GEM_JOB_ID}`;
    fakeNet.json(api, GEM_JOB);
    const posting = await read(`https://jobs.gem.com/acme-labs/${GEM_JOB_ID}?source=x`);
    expect(posting).toMatchObject({
      url: `https://jobs.gem.com/acme-labs/${GEM_JOB_ID}`,
      title: "Backend Engineer",
      company: "Acme Labs",
      firstPostedAt: Date.UTC(2026, 11, 1, 9),
    });
    expect(posting.location).toContain("Boston, MA");
    expect(posting.text).toContain("- Design and build APIs in TypeScript and Go");
    expect(fakeNet.urls()).toEqual([api]);

    expect(await reasonOf(read("https://jobs.gem.com/acme-labs/am9icG9zdDrGone"))).toBe(
      "not_found",
    );
    fakeNet.json(api, { ...GEM_JOB, title: null });
    expect(await reasonOf(read(`https://jobs.gem.com/acme-labs/${GEM_JOB_ID}`))).toBe(
      "unreachable",
    );
  });

  it("asks Personio for a job's text in English, then once more in the employer's own language", async () => {
    const xml = (url: string, texts: Record<string, string>) =>
      fakeNet.route(url, { headers: { "content-type": "text/xml" }, body: personioFeed(texts) });
    const own = "https://acme.jobs.personio.de/xml";
    const english = `${own}?language=en`;
    xml(english, { "11": LONG_POST, "12": "", "13": "" });
    xml(own, { "11": "", "12": LONG_POST, "13": "" });

    const first = await read("https://acme.jobs.personio.de/job/11");
    expect(first).toMatchObject({ company: "Acme GmbH", title: "Engineer 11" });
    expect(fakeNet.urls()).toEqual([english]);

    fakeNet.requests.length = 0;
    const second = await read("https://acme.jobs.personio.de/job/12?language=en");
    expect(second.text).toContain("We are looking for a backend engineer");
    // Its page is empty in English too.
    expect(second.url).toBe("https://acme.jobs.personio.de/job/12");
    expect(fakeNet.urls()).toEqual([english, own]);

    expect(await reasonOf(read("https://acme.jobs.personio.de/job/13"))).toBe("no_text");
    fakeNet.requests.length = 0;
    expect(await reasonOf(read("https://acme.jobs.personio.de/job/99"))).toBe("not_found");
    expect(fakeNet.urls()).toEqual([english]);
  });
});

describe("readJob on company career pages", () => {
  it("tries the board named after the company first, without fetching the page", async () => {
    fakeNet.json(`${GREENHOUSE_API}/airbnb/jobs/8306554?questions=true`, {
      ...GREENHOUSE_JOB,
      company_name: "Airbnb",
    });
    const posting = await read("https://careers.airbnb.com/positions/8306554?gh_jid=8306554");
    expect(posting).toMatchObject({ source: "greenhouse", company: "Airbnb" });
    expect(fakeNet.urls()).toEqual([`${GREENHOUSE_API}/airbnb/jobs/8306554?questions=true`]);
  });

  it("finds the board in the page's embed script when the guess misses", async () => {
    const link = "https://stripe.com/jobs/search?gh_jid=8172510";
    fakeNet.html(
      link,
      htmlPage({
        body: '<script src="https://boards.greenhouse.io/embed/job_board/js?for=stripejobs"></script>',
      }),
    );
    fakeNet.json(`${GREENHOUSE_API}/stripejobs/jobs/8172510?questions=true`, {
      ...GREENHOUSE_JOB,
      company_name: "Stripe",
    });
    const posting = await read(link);
    expect(posting).toMatchObject({ source: "greenhouse", company: "Stripe" });
    expect(fakeNet.urls()).toEqual([
      `${GREENHOUSE_API}/stripe/jobs/8172510?questions=true`,
      link,
      `${GREENHOUSE_API}/stripejobs/jobs/8172510?questions=true`,
    ]);
  });

  it("falls back to the page itself when no board answers", async () => {
    const link = "https://stripe.com/jobs/listing/engineer/1?gh_jid=1";
    fakeNet.html(
      link,
      htmlPage({
        head: jsonLdScript({
          "@type": "JobPosting",
          title: "Engineer",
          hiringOrganization: "Stripe",
          description: LONG_POST,
        }),
        body: "",
      }),
    );
    expect(await read(link)).toMatchObject({
      source: "jsonld",
      title: "Engineer",
      company: "Stripe",
    });
  });
});

describe("postingFromHtml", () => {
  const url = new URL("https://jobs.example.com/backend-engineer");

  it("prefers JSON-LD", () => {
    const html = htmlPage({
      head: jsonLdScript({
        "@type": "JobPosting",
        title: "Backend Engineer",
        hiringOrganization: { name: "Acme" },
        description: LONG_POST,
      }),
      body: "<main><p>Something else entirely</p></main>",
    });
    expect(postingFromHtml(html, url)).toMatchObject({
      source: "jsonld",
      title: "Backend Engineer",
      company: "Acme",
    });
  });

  it("falls back to the main text, the first heading and the site name", () => {
    const html = htmlPage({
      head: '<title>Careers | Acme</title><meta property="og:site_name" content="Acme">',
      body: `<nav><a>Home</a></nav><main><h1>Backend Engineer</h1>${LONG_POST}</main><footer>Cookie settings</footer>`,
    });
    const posting = postingFromHtml(html, url);
    expect(posting).toMatchObject({
      source: "page",
      title: "Backend Engineer",
      company: "Acme",
      location: "",
    });
    expect(posting.text).toMatch(/^Backend Engineer\n\nAbout the role\n\nWe are looking/);
    expect(posting.text).toContain("- Design and build APIs in TypeScript and Go");
    expect(posting.text).not.toMatch(/Home|Cookie/);
  });

  it("uses the page text when the JSON-LD description is only a teaser", () => {
    const html = htmlPage({
      head: jsonLdScript({
        "@type": "JobPosting",
        title: "Backend Engineer",
        hiringOrganization: "Acme",
        description: "Join us!",
      }),
      body: `<article>${LONG_POST}</article>`,
    });
    expect(postingFromHtml(html, url)).toMatchObject({
      source: "page",
      title: "Backend Engineer",
      company: "Acme",
    });
  });

  it("reads a SuccessFactors page's post, not its cookie notice, its menu or its buttons", () => {
    const posting = postingFromHtml(SUCCESSFACTORS_PAGE, url);
    expect(posting.source).toBe("page");
    expect(posting.text).toMatch(/^About the role\n\nWe are looking for a backend engineer/);
    expect(posting.text).toMatch(/Apply by the end of March\.$/);

    const plain = SUCCESSFACTORS_PAGE.replace(' itemprop="description"', "");
    expect(postingFromHtml(plain, url).text).toBe(posting.text);
  });

  it("leaves the notice and the menu out of a page that doesn't mark its post", () => {
    const html = SUCCESSFACTORS_PAGE.replace(' itemprop="description"', "").replace(
      ' class="jobdescription"',
      "",
    );
    const { text } = postingFromHtml(html, url);
    expect(text).toContain("We are looking for a backend engineer");
    expect(text).not.toMatch(/cookie|View all jobs/i);
    // A page with nothing but its notice has no post.
    const empty = html.replace(/<div id="innershell">[\s\S]*<\/aside><\/div>/, "");
    expect(reasonSync(() => postingFromHtml(empty, url))).toBe("no_text");
  });

  it("keeps a whole page whose outer box only says that it has a cookie notice", () => {
    for (const name of ["page has-cookie-banner", "no-cookie-notice", "hasCookieBar"]) {
      const html = htmlPage({ body: `<div class="${name}">${LONG_POST}</div>` });
      expect(postingFromHtml(html, url).text).toContain("We are looking for a backend engineer");
    }
  });

  it("takes every part of a marked post once, and the whole page when other names hold some of it", () => {
    const posting = (inside: string) =>
      postingFromHtml(
        htmlPage({
          body: `<p>Menu</p><div itemscope itemtype="https://schema.org/JobPosting">${inside}</div>`,
        }),
        url,
      ).text;
    const post = `<div itemprop="description">${LONG_POST}</div>`;
    const more = `<div itemprop="description"><p>We pay for your train ticket.</p></div>`;
    const alone = posting(post);
    expect(alone).toMatch(/^About the role/);
    expect(posting(post + more + post)).toBe(`${alone}\n\nWe pay for your train ticket.`);

    const employer = `<div itemprop="hiringOrganization" itemscope itemtype="https://schema.org/Organization"><div itemprop="description">${"We make bridges. ".repeat(30)}</div></div>`;
    expect(posting(employer + post)).toBe(alone);

    const needs = `<h3>You bring</h3><ul itemprop="qualifications"><li>Years of Rust</li></ul>`;
    expect(posting(post + needs)).toMatch(/^Menu[^]+You bring\n\n- Years of Rust$/);
  });

  it("takes a description outside a JobPosting for no post, and isn't misled by a picture's class", () => {
    const about = `<div itemscope itemtype="https://schema.org/Organization"><div itemprop="description">${"We make bridges. ".repeat(30)}</div></div>`;
    const html = htmlPage({ body: `<img class="cookie-banner" src="x.png">${about}${LONG_POST}` });
    expect(postingFromHtml(html, url).text).toContain("We are looking for a backend engineer");
  });

  it("treats a thin page as couldn't read, and names bot checks and login walls", () => {
    expect(
      reasonSync(() => postingFromHtml(htmlPage({ body: '<div id="app">Loading…</div>' }), url)),
    ).toBe("no_text");
    expect(
      reasonSync(() =>
        postingFromHtml(
          htmlPage({
            head: "<title>Just a moment...</title>",
            body: "<p>Checking your browser</p>",
          }),
          url,
        ),
      ),
    ).toBe("blocked");
    expect(
      reasonSync(() =>
        postingFromHtml(htmlPage({ body: "<form>Email</form>" }), new URL("https://x.com/login")),
      ),
    ).toBe("login_required");
  });
});

function reasonSync(run: () => unknown): JobReadReason | null {
  try {
    run();
    return null;
  } catch (error) {
    if (!(error instanceof JobReadError)) throw error;
    return error.reason;
  }
}

describe("board references in career pages", () => {
  it("finds Greenhouse and Ashby boards", () => {
    expect(
      greenhouseToken(
        '<script src="https://boards.greenhouse.io/embed/job_board/js?for=airbnb"></script>',
      ),
    ).toBe("airbnb");
    expect(
      greenhouseToken(
        '<iframe src="https://job-boards.greenhouse.io/embed/job_app?token=1&amp;for=acme">',
      ),
    ).toBe("acme");
    expect(greenhouseToken('<a href="https://boards.greenhouse.io/acme/jobs/123">')).toBe("acme");
    expect(greenhouseToken("<p>No board</p>")).toBeNull();
    expect(
      ashbyOrg('<script src="https://jobs.ashbyhq.com/Acme%20Labs/embed?version=2"></script>'),
    ).toBe("Acme Labs");
  });
});
