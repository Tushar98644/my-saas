import { describe, expect, it } from "vitest";
import { jazzhrCompanyName, parseJazzhr } from "./jazzhr";
import { FeedShapeError } from "./shared";

// Shaped like a JazzHR careers page at {company}.applytojob.com/apply (trimmed).
const PAGE = `<html><head><title>Acme &amp; Co - Career Page</title></head><body>
<div class='col col-xs-7 jobs-list'>
<h2 class='page-title page-title-open'>Current Openings</h2>
<ul class='list-group'>
<li class="list-group-item">
  <h3 class='list-group-item-heading'>
    <a href="https://acme.applytojob.com/apply/WpIfUaLo9Q/Associate-Editor?source=x">
      Associate Editor                                    </a>
  </h3>
  <ul class='list-inline list-group-item-text'>
    <li><i class='fa fa-map-marker'></i>New York, NY</li>
    <li><i class='fa fa-sitemap'></i>Editorial</li>
  </ul>
</li>
<li class="list-group-item">
  <h3 class='list-group-item-heading'>
    <a href="https://acme.applytojob.com/apply/6aLF9uOQ3l/Sales-Lead">Sales Lead</a>
  </h3>
  <ul class='list-inline list-group-item-text'>
    <li><i class='fa fa-map-marker'></i>Remote</li>
  </ul>
</li>
<li class="list-group-item">
  <h3 class='list-group-item-heading'><a href="https://evil.example.com/apply/zzzzzzzz/x">Bad</a></h3>
</li>
</ul></div></body></html>`;

describe("parseJazzhr", () => {
  it("reads each job's title, place and link, without a date", () => {
    const jobs = parseJazzhr(PAGE, "Acme & Co");
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toMatchObject({
      externalId: "WpIfUaLo9Q",
      company: "Acme & Co",
      title: "Associate Editor",
      location: "New York, NY",
      remote: false,
      postedAt: null,
      listingOnly: true,
      url: "https://acme.applytojob.com/apply/WpIfUaLo9Q/Associate-Editor",
    });
    expect(jobs[1]).toMatchObject({ externalId: "6aLF9uOQ3l", remote: true });
  });

  it("names the company from the page title", () => {
    expect(jazzhrCompanyName(PAGE)).toBe("Acme & Co");
  });

  it("refuses a page that isn't a careers page", () => {
    expect(() => parseJazzhr("<html><body>Hi</body></html>", "Acme")).toThrow(FeedShapeError);
  });
});
