import { describe, expect, it } from "vitest";
import {
  captureSignupSource,
  cleanSignupSource,
  formatSourceCookie,
  landingSource,
  parseSourceCookie,
  SOURCE_COOKIE,
} from "./signup-source";

const SITE = "https://ottosensei.com";

describe("landingSource", () => {
  it("keeps the path, the other site's host and the tags, never the query", () => {
    expect(
      landingSource(
        `${SITE}/salary/25-an-hour?utm_source=reddit&utm_medium=social&utm_campaign=dec&ref=ABC123&q=ada@example.com`,
        "https://www.google.com/search?q=salary",
      ),
    ).toEqual({
      path: "/salary/25-an-hour",
      referrer: "www.google.com",
      utmSource: "reddit",
      utmMedium: "social",
      utmCampaign: "dec",
      ref: "ABC123",
    });
  });

  it("drops our own site as a referrer, with or without www", () => {
    expect(landingSource(`${SITE}/`, "https://www.ottosensei.com/pricing")).toEqual({ path: "/" });
    expect(landingSource(`${SITE}/`, "not a url")).toEqual({ path: "/" });
  });

  it("hides a share link's token", () => {
    expect(landingSource(`${SITE}/s/secret-token`, "").path).toBe("/s/:token");
  });
});

describe("cleanSignupSource", () => {
  it("limits each value's characters and length and drops anything like an email", () => {
    expect(
      cleanSignupSource({
        path: "/ok<script>",
        referrer: "Bad Host",
        utmSource: "a".repeat(300),
        utmMedium: "ada@example.com",
        utmCampaign: "spring sale",
        ref: "!!!",
      }),
    ).toEqual({ utmSource: "a".repeat(100), utmCampaign: "spring_sale" });
  });
});

describe("the cookie", () => {
  const source = { path: "/pt-BR/sal%C3%A1rio", referrer: "t.co", utmSource: "x", ref: "R1" };

  it("reads back what it wrote, escaped as sent or unescaped as Next hands it over", () => {
    const value = formatSourceCookie(source);
    expect(value).not.toMatch(/[;,\s=]/);
    expect(parseSourceCookie(value)).toEqual(source);
    expect(parseSourceCookie(decodeURIComponent(value))).toEqual(source);
  });

  it("is null when empty, broken or holding nothing usable", () => {
    expect(parseSourceCookie(undefined)).toBeNull();
    expect(parseSourceCookie("%E0%A4%A")).toBeNull();
    expect(parseSourceCookie("p=nope")).toBeNull();
  });
});

describe("captureSignupSource", () => {
  const page = (cookie = "") => ({ cookie, referrer: "https://news.ycombinator.com/" });

  it("sets the cookie on the first page only", () => {
    const doc = page();
    expect(captureSignupSource(doc, `${SITE}/blog?utm_source=hn`, false)).toBe(true);
    expect(doc.cookie).toMatch(
      new RegExp(`^${SOURCE_COOKIE}=[^;]+; Max-Age=2592000; Path=/; SameSite=Lax; Secure$`),
    );
    expect(parseSourceCookie(doc.cookie.split(";")[0]?.slice(SOURCE_COOKIE.length + 1))).toEqual({
      path: "/blog",
      referrer: "news.ycombinator.com",
      utmSource: "hn",
    });

    const later = page(`a=1; ${SOURCE_COOKIE}=p%3D%252F`);
    expect(captureSignupSource(later, `${SITE}/pricing`, false)).toBe(false);
    expect(later.cookie).toBe(`a=1; ${SOURCE_COOKIE}=p%3D%252F`);
  });

  it("sets nothing for a visitor who refuses tracking", () => {
    const doc = page();
    expect(captureSignupSource(doc, `${SITE}/`, true)).toBe(false);
    expect(doc.cookie).toBe("");
  });
});
