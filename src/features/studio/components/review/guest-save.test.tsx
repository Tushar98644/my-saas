import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { inStudio } from "../testing";
import { GuestSave, showGuestSave } from "./guest-save";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("showGuestSave", () => {
  it("shows only once the visitor is known to be signed out, and not for a scan", () => {
    expect(showGuestSave({ user: null, loading: false }, false)).toBe(true);
    expect(showGuestSave({ user: null, loading: true }, false)).toBe(false);
    expect(showGuestSave({ user: { id: "u1" }, loading: false }, false)).toBe(false);
    expect(showGuestSave({ user: null, loading: false }, true)).toBe(false);
  });
});

describe("GuestSave", () => {
  it("says the resume stays in the account and counts the problems to fix", () => {
    const html = text(renderToStaticMarkup(inStudio(<GuestSave problems={3} onSave={() => {}} />)));
    expect(html).toContain("Save your resume and fix it free");
    expect(html).toContain("not only on this device");
    expect(html).toContain("Then fix the 3 problems Otto found.");
    expect(html).toContain("Save my resume");
  });

  it("leaves the count out when nothing failed", () => {
    const html = text(renderToStaticMarkup(inStudio(<GuestSave problems={0} onSave={() => {}} />)));
    expect(html).not.toContain("Then fix");
  });
});
