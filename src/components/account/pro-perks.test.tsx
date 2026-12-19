import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlanPerks } from "./pro-perks";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("PlanPerks", () => {
  it("lists monthly limits for every billing length, next to Free's line fixes", () => {
    for (const interval of [undefined, "2week", "month", "3month"] as const) {
      const html = text(renderToStaticMarkup(<PlanPerks plan="pro" interval={interval} />));
      expect(html).toContain("150 tailored versions a month");
      expect(html).toContain("Not on Free.");
      expect(html).toContain("750 line fixes a month Free has 3 a month.");
      expect(html).not.toMatch(/portfolio/i);
      expect(html).toContain("All 6 formats, up to 25 resumes and Word downloads");
      expect(html).toContain("Free has 1 resume, Classic and Compact, and PDFs.");
      expect(html).toContain(
        "Every job match with its apply link, and the work-rights check",
      );
      expect(html).not.toMatch(/every application|unlimited/i);
      expect(html).toContain(
        interval === "3month"
          ? "Limits reset each month, on the day of the month your plan started."
          : interval === "2week"
            ? "Limits reset every 2 weeks, when your plan renews."
            : "Limits reset each month, when your plan renews.",
      );
      expect(html).toContain("Uploads always work, read by the basic reader past the AI reads.");
      expect(html).toContain("PDF downloads stay free on every plan.");
      expect(html).not.toContain("1st");
    }
  });

  it("offers the trial's own allowance first, then Pro's, and says what the trial costs", () => {
    const trial = text(renderToStaticMarkup(<PlanPerks plan="pro" trial />));
    expect(trial).toContain("10 tailored versions during the trial");
    expect(trial).toContain("Then 150 a month on Pro.");
    expect(trial).toContain("50 line fixes during the trial");
    expect(trial).not.toMatch(/portfolio|goes public/i);
    expect(trial).toContain(
      "$1 for 7 days. Cancel before the trial ends and you pay nothing more.",
    );
    expect(trial).not.toMatch(/unlimited/i);
  });
});
