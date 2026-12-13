import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pageFromHtml } from "../testing/mini-dom";
import { isBoardList, isSplitBoard, readBoardPost } from "./boards";
import { applicationForm, detectJobPage } from "./detect";
import { readFormPost, readPagePost, readPost } from "./post";

const fixture = (file: string) =>
  readFileSync(new URL(`../../fixtures/${file}`, import.meta.url), "utf8");
const detect = (file: string, url: string, framed = false) =>
  detectJobPage(pageFromHtml(fixture(file), url), framed);

describe("detectJobPage, on any site", () => {
  it("finds a declared JobPosting and reads it", () => {
    const url = "https://www.northwind.example/careers/senior-full-stack-engineer";
    expect(detect("auto/jobposting.html", url)).toEqual({ kind: "post", via: "jsonld" });
    const post = readPagePost(pageFromHtml(fixture("auto/jobposting.html"), url));
    expect(post).toMatchObject({
      site: "other",
      title: "Senior Full-Stack Engineer",
      company: "Northwind",
      source: "jsonld",
    });
    expect(
      detect("careers-jsonld.html", "https://litware.example/careers/product-designer"),
    ).toEqual({ kind: "post", via: "jsonld" });
  });

  it("finds a hiring system's page by its address and one by its markup", () => {
    expect(
      detect(
        "workday.html",
        "https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/US-CA-Remote/Senior-Security-Engineer_JR2022836",
      )?.kind,
    ).toBe("post");
    const icims =
      "<html><body><h1>Warehouse Supervisor</h1><p>Lead the night shift.</p></body></html>";
    expect(
      detectJobPage(
        pageFromHtml(
          icims,
          "https://careers-contoso.icims.com/jobs/4821/warehouse-supervisor/job?in_iframe=1",
        ),
        true,
      ),
    ).toEqual({ kind: "post", via: "ats" });
    const taleo =
      '<html><body><h1>Nurse</h1><div id="requisitionDescriptionInterface">Care.</div></body></html>';
    expect(detectJobPage(pageFromHtml(taleo, "https://jobs.hospital.example/search"))).toEqual({
      kind: "post",
      via: "ats",
    });
  });

  it("leaves a page around a hiring system's frame to the frame", () => {
    expect(detect("auto/ats-frame.html", "https://www.contoso.example/careers/4821")).toEqual({
      kind: "frame",
    });
  });

  it("finds a plain careers page by its address, one Apply and a job's sections", () => {
    const url = "https://proseware.example/careers/customer-success-manager";
    expect(detect("auto/heuristic.html", url)).toEqual({ kind: "post", via: "heuristic" });
    expect(readPagePost(pageFromHtml(fixture("auto/heuristic.html"), url))).toMatchObject({
      title: "Customer Success Manager",
      source: "readable",
    });
    // The same page anywhere else, or in a frame, isn't enough.
    expect(
      detect("auto/heuristic.html", "https://proseware.example/blog/customer-success"),
    ).toBeNull();
    expect(detect("auto/heuristic.html", url, true)).toBeNull();
    // A careers page with no Apply waits for the toolbar button.
    expect(detect("careers-plain.html", "https://proseware.example/careers/csm")).toBeNull();
  });

  it("finds an application form: a resume upload, name and email", () => {
    const url = "https://www.northwind.example/careers/senior-full-stack-engineer/apply";
    expect(detect("auto/apply-form.html", url)).toEqual({ kind: "form" });
    const form = applicationForm(pageFromHtml(fixture("auto/apply-form.html"), url).root);
    expect(form?.getAttribute("id")).toBe("apply");
  });

  it("never takes a sign-in page for an application", () => {
    const page = pageFromHtml(
      fixture("forms/workday-signin.html"),
      "https://example.com/careers/1/apply",
    );
    expect(applicationForm(page.root)).toBeNull();
  });

  it.each([
    [
      "auto/not-news.html",
      "https://dailyledger.example/2026/12/08/jobs/hiring-slows-openings-fall",
    ],
    ["auto/not-shop.html", "https://fabrikam.example/products/trail-runner-2"],
    ["auto/not-shop.html", "https://fabrikam.example/careers/trail-runner-2"],
    ["auto/not-listing.html", "https://proseware.example/careers/jobs"],
    ["auto/not-listing.html", "https://proseware.example/careers/jobs/open"],
  ])("stays away from %s at %s", (file, url) => {
    expect(detect(file, url)).toBeNull();
  });

  it("stays away from pages that aren't web pages, or are mail and banking", () => {
    const mail =
      "<html><body><h1>Inbox</h1><a>Compose</a><p>Your application was received. Responsibilities, requirements, benefits.</p></body></html>";
    expect(
      detectJobPage(pageFromHtml(mail, "https://mail.example.com/mail/u/0/#inbox")),
    ).toBeNull();
    expect(detectJobPage(pageFromHtml(mail, "chrome://extensions/"))).toBeNull();
  });

  it("reads a careers page whose inline scripts come before its words", () => {
    const url = "https://jobs.fabrikam.example/en-us/details/200698543-3801/community-specialist";
    expect(detect("auto/script-heavy.html", url)).toEqual({ kind: "post", via: "heuristic" });
  });

  it("knows Rippling's, Gem's, Pinpoint's and Workable's job boards by address", () => {
    const blank = (url: string) =>
      detectJobPage(pageFromHtml("<html><body><h1>Job</h1></body></html>", url));
    for (const url of [
      "https://ats.rippling.com/en-GB/rippling/jobs/96601a74-e7b6-469d-8c69-6fdfd1c83bc0",
      "https://jobs.gem.com/gem/am9icG9zdDoxt66pB6mvVDH0kCIS4bLF",
      "https://workwithus.pinpointhq.com/en/postings/6fc547ee-7139-41eb-92c8-add28d89e8c5",
      "https://jobs.workable.com/view/kXfYPSCgvxV4fR4YZScQ7v/product-sales-executive",
    ])
      expect(blank(url)).toEqual({ kind: "post", via: "ats" });
    expect(blank("https://ats.rippling.com/rippling/jobs")).toBeNull();
    // Their apply steps are forms, found by their fields once drawn, never posts by address.
    expect(
      blank("https://ats.rippling.com/rippling/jobs/96601a74-e7b6-469d-8c69-6fdfd1c83bc0/apply"),
    ).toBeNull();
    expect(
      blank(
        "https://workwithus.pinpointhq.com/en/postings/6fc547ee-7139-41eb-92c8-add28d89e8c5/applications/new",
      ),
    ).toBeNull();
  });

  it("defers only to a Greenhouse frame that names its job", () => {
    const around = (src: string) =>
      detectJobPage(
        pageFromHtml(
          `<html><body><h1>Account Executive</h1><iframe src="${src}"></iframe></body></html>`,
          "https://careers.airbnb.example/positions/8365363",
        ),
      );
    expect(
      around(
        "https://job-boards.greenhouse.io/embed/job_app?for=airbnb&validityToken=X&token=8365363",
      ),
    ).toEqual({ kind: "frame" });
    expect(
      around("https://job-boards.greenhouse.io/embed/job_app?for=airbnb&validityToken=X"),
    ).toBeNull();
  });

  it("takes a WordPress careers page called an article only with more of a job's sections", () => {
    const sections = (count: number) =>
      [
        "Responsibilities",
        "Requirements",
        "Qualifications",
        "Benefits",
        "Salary range",
        "Full-time",
      ]
        .slice(0, count)
        .map(
          (name) => `<h2>${name}</h2><p>${"Details about this part of the role. ".repeat(6)}</p>`,
        )
        .join("");
    const html = (count: number) =>
      `<html><head><meta property="og:type" content="article"></head><body><h1>Account Executive</h1>${sections(count)}<a href="#apply">Apply now</a></body></html>`;
    const url = "https://careers.contoso.example/positions/8365363";
    expect(detectJobPage(pageFromHtml(html(3), url))).toBeNull();
    expect(detectJobPage(pageFromHtml(html(5), url))).toEqual({ kind: "post", via: "heuristic" });
  });
});

describe("an apply form built of web components (SmartRecruiters)", () => {
  const url =
    "https://jobs.smartrecruiters.com/oneclick-ui/company/Contoso/publication/3f6a1c2e-8b4d-4e1f-9a7c-5d2b8e0f4a61?dcr_ci=Contoso";
  const page = () => pageFromHtml(fixture("forms/smartrecruiters-oneclick.html"), url);

  it("finds the form through its fields' open shadow roots", () => {
    expect(detectJobPage(page())).toEqual({ kind: "form" });
    expect(applicationForm(page().root)?.getAttribute("id")).toBe("oneclick-form");
  });

  it("finds nothing when the same fields sit in closed shadow roots", () => {
    const closed = fixture("forms/smartrecruiters-oneclick.html").replace(
      /shadowrootmode="open"/g,
      'shadowrootmode="closed"',
    );
    expect(applicationForm(pageFromHtml(closed, url).root)).toBeNull();
  });

  it("stands the form's title and questions in for the post when the job's page isn't known", () => {
    const post = readFormPost(page());
    expect(post).toMatchObject({
      site: "smartrecruiters",
      title: "Logistics Coordinator",
      source: "form",
    });
    // Labels from inside the components count as the form's words; Otto's own card never does.
    expect(post?.text).toContain("Phone number");
    expect(post?.text).not.toContain("Notice period");
  });

  it("reads a SmartRecruiters apply step as a form, never as the post", () => {
    const apply =
      "https://jobs.smartrecruiters.com/Contoso/744000166814409-logistics-coordinator/apply";
    expect(
      readPost(pageFromHtml(fixture("forms/smartrecruiters-oneclick.html"), apply)),
    ).toBeNull();
    expect(
      detectJobPage(pageFromHtml(fixture("forms/smartrecruiters-oneclick.html"), apply)),
    ).toEqual({ kind: "form" });
  });
});

describe("a board's split view: the picked job beside the list (foundit)", () => {
  const url = "https://www.foundit.in/srp/results?query=software%20engineer&locations=Bengaluru";
  const html = fixture("foundit-search.html");
  // Picking the second card: foundit moves "activeCard" and draws that job in the panel.
  const picked = html
    .replace(
      'class="cardContainer activeCard" id="41870233"',
      'class="cardContainer" id="41870233"',
    )
    .replace(
      'class="cardContainer" id="41902117"',
      'class="cardContainer activeCard" id="41902117"',
    )
    .replace(
      '<h1 class="jdTitle">Senior Data Analyst</h1>',
      '<h1 class="jdTitle">Backend Engineer (Go)</h1>',
    )
    .replace(/Contoso Analytics\s*<\/div>/, "Fabrikam Payments</div>")
    .replace(
      '<span>Bengaluru / Bangalore</span></div></div>\n      <div class="highlightsRow"><div><i class="mqfisrp-building',
      '<span>Hyderabad / Secunderabad, Telangana</span></div></div>\n      <div class="highlightsRow"><div><i class="mqfisrp-building',
    )
    .replace(
      /<p class="jobDescInfoNew">[\s\S]*?<\/p>/,
      '<p class="jobDescInfoNew">Build payment APIs in Go for card and UPI payments. Own services end to end, from design to on-call. You have 3+ years of backend experience, know PostgreSQL and Kafka, and write tests.</p>',
    );

  it("finds the panel's job and reads it under the job's own address", () => {
    expect(detectJobPage(pageFromHtml(html, url))).toEqual({ kind: "post", via: "board" });
    const post = readPagePost(pageFromHtml(html, url));
    expect(post).toMatchObject({
      site: "other",
      url: "https://www.foundit.in/seeker/job-details?id=41870233",
      title: "Senior Data Analyst",
      company: "Contoso Analytics",
      location: "Bengaluru / Bangalore",
      source: "page",
    });
    expect(post?.text).toContain("Write SQL against Snowflake");
    expect(post?.text).not.toContain("Backend Engineer");
  });

  it("follows a new pick in the list", () => {
    const post = readPagePost(pageFromHtml(picked, url));
    expect(post).toMatchObject({
      url: "https://www.foundit.in/seeker/job-details?id=41902117",
      title: "Backend Engineer (Go)",
      company: "Fabrikam Payments",
      location: "Hyderabad / Secunderabad, Telangana",
    });
    expect(post?.text).toContain("PostgreSQL and Kafka");
  });

  it("keeps the id with the job the panel shows while it catches up with a pick", () => {
    // The card moved, the panel still shows the first job.
    const stale = html
      .replace(
        'class="cardContainer activeCard" id="41870233"',
        'class="cardContainer" id="41870233"',
      )
      .replace(
        'class="cardContainer" id="41902117"',
        'class="cardContainer activeCard" id="41902117"',
      );
    expect(readBoardPost(pageFromHtml(stale, url))).toMatchObject({
      title: "Senior Data Analyst",
      url: "https://www.foundit.in/seeker/job-details?id=41870233",
    });
  });

  it("waits while the panel loads, and keeps the last job on the list meanwhile", () => {
    const loading = html.replace(
      /<div class="jdHeaderNew">[\s\S]*?<div class="jdHighlights">/,
      '<div class="shimmerJobHeader"><div class="titleSection"><div class="jdTitle shimmerBG"></div></div></div><div class="jdHighlights">',
    );
    expect(readBoardPost(pageFromHtml(loading, url))).toBeNull();
    expect(isBoardList(url)).toBe(true);
    expect(isBoardList("https://www.foundit.in/seeker/job-details?id=41870233")).toBe(false);
  });

  it("works on foundit's other countries, and nowhere else with the same markup", () => {
    const sg = "https://www.foundit.sg/srp/results?query=data%20analyst";
    expect(isSplitBoard(sg)).toBe(true);
    expect(readPagePost(pageFromHtml(html, sg))?.url).toBe(
      "https://www.foundit.sg/seeker/job-details?id=41870233",
    );
    expect(isSplitBoard("https://www.foundit.com.ph/srp/results?query=nurse")).toBe(true);
    const elsewhere = "https://jobs.contoso.example/srp/results?query=analyst";
    expect(isSplitBoard(elsewhere)).toBe(false);
    expect(readBoardPost(pageFromHtml(html, elsewhere))).toBeNull();
    // A company name foundit hides is no company.
    const hidden = html.replace(/Contoso Analytics\s*<\/div>/, "Company name confidential</div>");
    expect(readPagePost(pageFromHtml(hidden, url))?.company).toBe("");
  });
});
