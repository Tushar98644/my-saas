import { describe, expect, it } from "vitest";
import { FeedShapeError } from "./shared";
import { parseZoho, zohoCompanyName } from "./zoho";

// Shaped like a Zoho Recruit career site's RSS at {company}.zohorecruit.com/jobs/Careers/rss (trimmed).
const FEED = `<?xml version='1.0' encoding='utf-8'?>
<rss xmlns:atom='http://www.w3.org/2005/Atom' version='2.0'>
<channel>
<title>Seaplane Asia - Careers</title><language>en-US</language>
<link>https://seaplaneasia.zohorecruit.com/jobs/Careers/rss</link>
<description>Post jobs to job search engines, job boards and the web in just a click</description>
<item>
<title><![CDATA[Engineering and Maintenance Internship]]></title>
<link>https://seaplaneasia.zohorecruit.com/jobs/Careers/845656000001770001/Engineering-and-Maintenance-Internship?source=RSS</link><description><![CDATA[Category: Airline - Aviation <br><br>Location: Bangkok Krung Thep Maha Nakhon (Bangkok) Thailand <br><br><br><span id="spandesc"><div>SiamSeaplane is looking for one intern.</div></span>]]></description><guid isPermaLink='false'>845656000001770001</guid><pubDate>Wed, 25 Nov 2026 12:00:00 PST</pubDate>
</item>
<item>
<title><![CDATA[Bad link]]></title>
<link>https://evil.example.com/jobs/1</link><guid isPermaLink='false'>123456789</guid>
</item>
</channel></rss>`;

describe("parseZoho", () => {
  it("reads title, place, date, text and the post link without the RSS tag", () => {
    const jobs = parseZoho(FEED, "Seaplane Asia");
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      externalId: "845656000001770001",
      company: "Seaplane Asia",
      title: "Engineering and Maintenance Internship",
      location: "Bangkok Krung Thep Maha Nakhon (Bangkok) Thailand",
      postedAt: Date.parse("Wed, 25 Nov 2026 12:00:00 PST"),
      url: "https://seaplaneasia.zohorecruit.com/jobs/Careers/845656000001770001/Engineering-and-Maintenance-Internship",
    });
    expect(jobs[0]!.text).toContain("SiamSeaplane is looking for one intern.");
    expect(jobs[0]!.text).not.toContain("Category:");
  });

  it("names the company from the channel title", () => {
    expect(zohoCompanyName(FEED)).toBe("Seaplane Asia");
  });

  it("refuses a page that isn't RSS", () => {
    expect(() => parseZoho("<html></html>", "Acme")).toThrow(FeedShapeError);
  });
});
