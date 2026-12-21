import { describe, expect, it } from "vitest";
import { jobPlaceTokens } from "@/features/jobs/lib/facts/job-places";
import { pageupFeedUrl, parsePageup } from "./pageup";
import { FeedShapeError } from "./shared";

// Shaped like a careers site's feed at careers.pageuppeople.com/{client}/cw/en/rss (trimmed; made-up jobs).
const item = (id: number, title: string, place: string, type: string, closes = "") => `<item>
  <guid isPermaLink="true">https://careers.pageuppeople.com/541/cw/en/job/${id}</guid>
  <link>https://careers.pageuppeople.com/541/cw/en/job/${id}</link><title>${title}</title>
  <description>Short</description><pubDate>Mon, 21 Dec 2026 07:10:00 Z</pubDate>
  <job:closingDate>${closes}</job:closingDate><job:location>${place}</job:location>
  <job:description>&lt;p&gt;Cook &amp;amp; serve&lt;/p&gt;</job:description>
  <job:workType>${type}</job:workType></item>`;
const feed = (...items: string[]) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title />${items.join("")}</channel></rss>`;

describe("PageUp careers feeds", () => {
  it("reads the post, its dates and its place", () => {
    const jobs = parsePageup(
      feed(
        item(729334, "Chef &amp; Manager", "NSW|Huntingwood", "Part Time"),
        item(730023, "Cook", "WA|Perth", "Casual", "Wed, 20 Jan 2027 05:30:00 GMT"),
        item(730024, "Nurse", "VIC|Bundoora,QLD|Cairns", "Full Time"),
        item(730024, "Nurse", "VIC|Bundoora", "Full Time"),
      ),
      "Muster",
      "541",
    );
    expect(jobs).toHaveLength(3);
    expect(jobs[0]).toEqual({
      externalId: "729334",
      company: "Muster",
      title: "Chef & Manager",
      location: "Huntingwood, NSW, Australia",
      remote: false,
      employmentType: "part_time",
      postedAt: Date.UTC(2026, 11, 21, 7, 10),
      validThrough: null,
      url: "https://careers.pageuppeople.com/541/cw/en/job/729334",
      text: "Cook & serve",
    });
    // Western Australia, not Washington.
    expect(jobPlaceTokens(jobs[1]!.location)).toEqual(["AU"]);
    expect(jobs[1]).toMatchObject({
      employmentType: "temporary",
      validThrough: Date.UTC(2027, 0, 20, 5, 30),
    });
    expect(jobs[2]!.location).toBe("Bundoora, VIC, Australia · Cairns, QLD, Australia");
  });

  it("leaves other countries' places as they are written", () => {
    const [job] = parsePageup(
      feed(item(1, "Lecturer", "Fort Lauderdale-Davie, Florida", "")),
      "X",
      "9",
    );
    expect(job!.location).toBe("Fort Lauderdale-Davie, Florida");
    expect(pageupFeedUrl("541")).toBe("https://careers.pageuppeople.com/541/cw/en/rss");
    expect(() => parsePageup("<html></html>", "X", "9")).toThrow(FeedShapeError);
  });
});
