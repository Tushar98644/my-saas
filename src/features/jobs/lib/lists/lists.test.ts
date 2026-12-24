import { describe, expect, it } from "vitest";
import { linksOf } from "./links";
import { chooseLists, listAt, listInstead, listsNear, listTitle, roleIn } from "./lists";
import { ROLE_SUBJECTS } from "./subjects";

const live = new Set([
  "software-engineer",
  "software-engineer/united-states",
  "embedded-software-engineer",
  "chef",
  "in/united-states",
]);
const near = (titles: string[], country: string | null, most?: number) =>
  listsNear({ titles, country }, live, most).map(({ path }) => path);

describe("job lists by address and by title", () => {
  it("reads a list's address back, and knows the ones no list can have", () => {
    expect(listAt("remote-chef/germany")).toMatchObject({
      path: "remote-chef/germany",
      params: { q: "chef", workplace: "remote", country: "DE" },
    });
    expect(listTitle(listAt("in/united-states")!)).toBe("Jobs in the United States");
    expect(listAt("juggler")).toBeNull();
    expect(listAt("chef/nowhere-at-all")).toBeNull();
  });

  it("reads the roles under visa sponsorship and startups, with and without a country", () => {
    const visa = listAt("visa-sponsorship/software-engineer-united-kingdom")!;
    expect(visa).toMatchObject({
      path: "visa-sponsorship/software-engineer-united-kingdom",
      params: { q: "software engineer", visa: "1", country: "GB" },
    });
    expect(listTitle(visa)).toBe("Software engineer visa sponsorship jobs in the UK");
    expect(listTitle(listAt("visa-sponsorship/startups-germany")!)).toBe(
      "Startup jobs with visa sponsorship in Germany",
    );
    expect(listAt("startups/physician-assistant")?.params).toMatchObject({
      q: "physician assistant",
      startup: "1",
    });
    expect(listAt("visa-sponsorship/london")?.place?.kind).toBe("city");
    expect(listAt("visa-sponsorship/software-engineer-atlantis")).toBeNull();
  });

  it("sends people from a list that went to the closest one that is open", () => {
    const open = new Set(["chef", "chef/germany", "visa-sponsorship"]);
    expect(listInstead("chef/berlin", open)).toBe("chef/germany");
    expect(listInstead("chef/canada", open)).toBe("chef");
    expect(listInstead("visa-sponsorship/chef-germany", open)).toBe("chef/germany");
    expect(listInstead("visa-sponsorship/nurse-united-states", open)).toBe("visa-sponsorship");
    expect(listInstead("in/france", open)).toBeNull();
  });

  it("finds the longest role a title names, as whole words only", () => {
    expect(roleIn("Senior Embedded Software Engineer (f/m/d)")?.slug).toBe(
      "embedded-software-engineer",
    );
    expect(roleIn("Staff Software Engineer, Payments")?.slug).toBe("software-engineer");
    expect(roleIn("Cookie policy lead")).toBeNull();
  });

  it("links the commonest roles in the country, else everywhere, and only lists that are open", () => {
    const titles = ["Chef", "Software Engineer II", "Sr. Software Engineer", "Plumber"];
    expect(near(titles, "US")).toEqual([
      "software-engineer/united-states",
      "chef",
      "in/united-states",
    ]);
    expect(near(titles, "US", 2)).toEqual(["software-engineer/united-states", "in/united-states"]);
    expect(near(titles, null)).toEqual(["software-engineer", "chef"]);
    expect(near(["Wizard"], "FR")).toEqual([]);
  });
});

describe("choosing lists", () => {
  const jobs = (from: number, n: number) => Int32Array.from({ length: n }, (_, at) => from + at);

  const roles = ROLE_SUBJECTS.slice(0, 12);
  const choose = (had?: ReadonlySet<string>, berlin = 100) =>
    chooseLists(
      async ({ q, workplace, visa, startup }) => {
        const at = roles.findIndex((role) => role.params.q === q) * 1_000;
        if (at < 0 || startup) return { jobs: jobs(0, 0), countries: [], cities: [] };
        if (visa || workplace) return { jobs: jobs(at + 280, 100), countries: [], cities: [] };
        return {
          jobs: jobs(at, 400),
          countries: [
            { code: "DE", jobs: jobs(at, 150) },
            { code: "GB", jobs: jobs(at + 150, 130) },
            { code: "CA", jobs: jobs(at + 280, 30) },
          ],
          cities: [{ city: 2_950_159, jobs: jobs(at, berlin) }],
        };
      },
      { had },
    );

  it("leaves out a list with the same jobs as a wider one", async () => {
    const { lists, instead } = await choose();
    expect(instead.get("software-engineer/berlin")).toBe("software-engineer/germany");
    expect(lists.map(({ path }) => path)).not.toContain("software-engineer/berlin");
    expect(instead.get("visa-sponsorship/software-engineer")).toBe("remote-software-engineer");
    const known = await choose(new Set(["software-engineer/berlin"]));
    expect(known.lists.map(({ path }) => path)).toContain("software-engineer/berlin");
  });

  it("links every list from at least five others", async () => {
    const { lists } = await choose(undefined, 80);
    const linked = new Map(lists.map(({ path }) => [path, 0]));
    for (const list of lists) {
      const found = Object.values(linksOf(list, lists)).flat();
      const paths = new Set(found.map(({ path }) => path));
      expect(paths).not.toContain(list.path);
      for (const path of paths) linked.set(path, linked.get(path)! + 1);
    }
    expect(Math.min(...linked.values())).toBeGreaterThanOrEqual(5);
  });
});
