import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { emptyResume } from "@/features/resume/lib/schema";
import { inStudio } from "@/features/studio/components/testing";

vi.mock("next/navigation", () => ({ usePathname: () => "/studio" }));

const { FreeMatch } = await import("./free-match");

const resume = {
  ...emptyResume(0),
  experience: [
    {
      id: "job",
      company: "Ledgerly",
      title: "Engineer",
      location: "",
      startDate: "2021",
      endDate: "Present",
      bullets: [{ id: "b1", text: "Built the payments API in TypeScript" }],
    },
  ],
};

describe("FreeMatch", () => {
  it("shows how well it fits in one look, then what Otto would add", () => {
    const html = renderToStaticMarkup(
      inStudio(<FreeMatch source={resume} jobText={"Requirements\n- TypeScript\n- GraphQL"} />),
    );
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("This job has 2 must-haves. Your work proves 1.");
    expect(text.indexOf("Your work proves 1.")).toBeLessThan(text.indexOf("Let Otto tailor it"));
    expect(text).toContain("used your 2 free tailored versions this month.");
    expect(text).toContain("Try Pro for 7 days");
    expect(text).not.toContain("A free account gets");
  });

  it("scores the studio's resume the same way, with the post's title from its link", () => {
    const html = renderToStaticMarkup(
      inStudio(
        <FreeMatch
          source={resume}
          jobText={"Requirements\n- TypeScript\n- GraphQL"}
          job={{ title: "Senior Engineer" }}
        />,
      ),
    );
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("Match score");
    expect(text).toContain("“Senior Engineer” matches “Engineer” in your resume");
    expect(text).toContain("Add GraphQL to a line about your work");
    expect(text.indexOf("Your work proves")).toBeLessThan(text.indexOf("Match score"));
  });

  it("offers a signed-out visitor, who may already have an account, a way to sign in", () => {
    const html = renderToStaticMarkup(
      inStudio(
        <FreeMatch source={resume} jobText={"Requirements\n- TypeScript"} onSignIn={() => {}} />,
      ),
    );
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("Sign in A free account gets 2 tailored versions a month.");
  });
});
