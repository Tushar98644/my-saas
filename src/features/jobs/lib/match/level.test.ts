import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { flagsNow, labelsNow, levelNow } from "../store/labels";
import { jobType, typeFrom } from "../facts/job-type";
import { employmentTypeOf, LEVEL_UNSTATED, levelCode, readFlags } from "../store/codes";
import { jobSeniority, saysNoExperience, titleLevel, yearsAsked } from "./level";
import { RULES_VERSION } from "./match-index";

describe("titleLevel", () => {
  it.each([
    ["Software Engineer", null],
    ["Account Manager", null],
    ["Marketing Internships", "intern"],
    ["マーケティングインターン", "intern"],
    ["Internship Program Manager", null],
    ["Ausbildung zum Mechatroniker (m/w/d)", "junior"],
    ["Referent Ausbildung", null],
    ["株式会社例／営業職（未経験歓迎）", "junior"],
    ["IT業界未経験OK！営業", null],
    ["Assistant Store Manager", "lead"],
    ["Assistant Manager - Accounts Payable", null],
    ["Shift Supervisor", "lead"],
    ["Playground Supervisor", null],
    ["Meister / Techniker Elektrotechnik (m/w/d)", null],
    ["Planner I, Subdivision", "junior"],
    ["Phase I - Research Nurse", null],
    ["Program Manager I", null],
    ["Software Engineer II", "mid"],
    ["Technician I - III", null],
    ["Junior/Senior Java Developer", null],
    ["Head - Finance Digital Transformation", "director"],
    ["Retail Department Head", "lead"],
    ["Staff Software Engineer, Agent Platform", "lead"],
    ["Staff Geotechnical Engineer", null],
    ["Assistant Superintendent (New Grad 2027)", "junior"],
    ["RN - New Grads Welcome", null],
    ["Postdoctoral Research Fellow", null],
    ["Project Architect", null],
    ["Lead Generation Specialist", null],
    ["Associate Veterinarian", null],
    ["Senior Living Physical Therapist", null],
    ["Senior Care Assistant", "senior"],
    ["RN II - Level III NICU", "mid"],
    ["Alternance - Comptable (H/F)", "junior"],
    ["Stage ou alternance - Marketing", "intern"],
    ["Trainee Residenzleitung (m/w/d)", "junior"],
    ["Wohnbereichsleitung (m/w/d)", "lead"],
    ["Responsable d'équipe logistique H/F", "lead"],
    ["Chef de projet digital H/F", null],
    ["Enhetschef till Kiruna sjukhus", "lead"],
    ["Riaditeľ/Riaditeľka pobočky RP I", null],
    ["警備・防災センタースタッフ シニアの方大歓迎", null],
    ["高级医药代表", "senior"],
    ["高級旅館 和食調理人【静岡】", null],
  ])("%s is %s", (title, level) => expect(titleLevel(title)).toBe(level));
});

describe("jobSeniority", () => {
  const years = (text: string) => ({ years: yearsAsked(text) });
  it("says none when nothing states a level", () => {
    expect(jobSeniority("Software Engineer")).toBeNull();
    expect(jobSeniority("Sales Representative", { board: "director" })).toBeNull();
  });
  it("reads the years a post asks for, the most for junior and the least for senior", () => {
    const level = (text: string) => jobSeniority("Software Engineer", years(text));
    expect(level("5+ years of experience")).toBe("senior");
    expect(level("0-2 years of experience")).toBe("junior");
    // The years overall, not those of one part.
    expect(level("5-10 years of sales experience, 1 year of experience with AI tools")).toBe(
      "senior",
    );
    expect(level("Mindestens 5 Jahre Berufserfahrung")).toBe("senior");
  });
  it("reads years in words, in brackets and in Japanese", () => {
    const level = (text: string) => jobSeniority("Software Engineer", years(text));
    expect(level("Minimum of two (2) years of experience")).toBe("mid");
    expect(level("Five or more years of experience")).toBe("senior");
    expect(level("Three to Five (3 – 5) years combined clinical experience")).toBe("mid");
    expect(level("- 7+ years in B2B sales")).toBe("senior");
    expect(level("【必須】実務経験５年以上【歓迎】英語")).toBe("senior");
  });
  it("says no level when the years are choices that span levels", () => {
    const level = (text: string) => jobSeniority("Software Engineer", years(text));
    expect(
      level("Bachelor's degree and 6 years of experience, or Master's and 4 years of experience"),
    ).toBeNull();
    expect(level("Senior: 8+ years of experience\nJunior: 3+ years of experience")).toBeNull();
    expect(level("2-10 years of experience")).toBeNull();
  });
  it("skips years nobody is asked for", () => {
    const wished = "Requirements:\n1 year of experience\nPreferred Qualifications\n";
    expect(yearsAsked(`${wished}5+ years of banking experience`)?.most).toBe(1);
    expect(yearsAsked("Bevorzugt 2 Jahre Berufserfahrung")).toBeNull();
    expect(yearsAsked("You have up to 2 years of sales experience")).toBeNull();
    const swap = "One may be substituted for one year of education (10 years total experience)";
    expect(yearsAsked(`A minimum of 4 years related experience. ${swap}`)?.most).toBe(4);
    expect(yearsAsked("5+ years of sales experience, SaaS preferred")?.most).toBe(5);
    expect(yearsAsked("With over 10 years of experience, we build homes.")).toBeNull();
    expect(
      yearsAsked("The starting teacher salary for\n0 years of experience is $50,000"),
    ).toBeNull();
    expect(yearsAsked("5 years of critical care experience preferred")).toBeNull();
    expect(yearsAsked("High school diploma or 10 years of work experience")).toBeNull();
    expect(yearsAsked("Nurses with less than 1 year of experience: see internships")).toBeNull();
  });
  it("lets stated years overrule a title's Associate, not its Junior", () => {
    const three = years("3 years of experience");
    expect(jobSeniority("Research Associate")).toBe("junior");
    expect(jobSeniority("Research Associate", three)).toBe("mid");
    expect(jobSeniority("Junior Researcher", three)).toBe("junior");
    expect(jobSeniority("Research Associate", years("5 years of experience"))).toBeNull();
  });
  it("never calls who manages people junior for a year of experience or a register's word", () => {
    expect(jobSeniority("Hotel Assistant Manager", years("1 year of experience"))).toBeNull();
    expect(jobSeniority("自營電商通路專案主任/副理", { board: "junior" })).toBeNull();
    expect(jobSeniority("Experienced Cook", years("1-2 years of work experience"))).toBeNull();
    expect(jobSeniority("Cook", years("1-2 years of work experience"))).toBe("junior");
  });
  it("takes no experience needed only of the whole job", () => {
    expect(saysNoExperience("No prior experience required, we train you.")).toBe(true);
    expect(saysNoExperience("Prior healthcare experience is not required.")).toBe(false);
    expect(saysNoExperience("No prior experience required for all radiology interns.")).toBe(false);
    expect(saysNoExperience("Aucune expérience préalable requise.")).toBe(true);
    expect(saysNoExperience("営業経験（1年以上）。GA4は（未経験OK）")).toBe(false);
  });
});

describe("jobType", () => {
  it.each([
    ["Permanent contract", null],
    ["fulltime_fixed_term", "temporary"],
    ["Regular Part-time", "part_time"],
    ["Voll- oder Teilzeit", "full_or_part"],
    ["Internal", null],
    ["Service Contract Act", null],
    ["CDI ou CDD", null],
  ])("a board's %s is %s", (value, type) => expect(typeFrom(value)).toBe(type));

  it("lets an intern's title beat the board, but not for work beside studies", () => {
    expect(jobType("Data Intern", "full_time", "")).toBe("internship");
    expect(jobType("Werkstudent Marketing (m/w/d)", "internship", "")).toBe("part_time");
  });
  it("never calls an apprenticeship an internship", () => {
    expect(jobType("Ausbildung zum Mechatroniker", "internship", "")).toBeNull();
    expect(jobType("Apprentice Electrician", "internship", "")).toBeNull();
    expect(jobType("Alternance - Comptable", "full_time", "")).toBe("full_time");
  });
  it("lets the hours in a title beat the board's", () => {
    expect(jobType("Budtender Part Time", "full_time", "")).toBe("part_time");
    expect(jobType("Seasonal Budtender", "full_time", "")).toBe("full_time");
  });
  it("says nothing of how long where a title names both, or the post says otherwise", () => {
    const spanish = "Dependiente/a 24hs - Contrato indefinido";
    expect(jobType(`${spanish} y temporal`, null, "")).toBeNull();
    expect(jobType(spanish, null, "Contrato temporal 30 horas")).toBeNull();
    expect(jobType("Dependiente/a 24hs - Contrato temporal", null, "")).toBe("temporary");
  });
  it("reads a labelled line or a sentence about the job, never loose words", () => {
    const type = (text: string) => jobType("Nurse", null, text);
    expect(type("Employment Type: Full-time")).toBe("full_time");
    expect(type("This is a part-time position.")).toBe("part_time");
    expect(type("This is a full-time, 40 hours per week position.")).toBe("full_time");
    expect(type("- Full-time role, working in rotating shifts")).toBe("full_time");
    expect(type("Schedule & Hours\nPart time")).toBe("part_time");
    expect(type("Unbefristete Festanstellung in Vollzeit oder Teilzeit")).toBe("full_or_part");
    expect(type("Contrat CDD de 6 mois")).toBe("temporary");
    expect(type("Benefits for full-time and part-time staff")).toBeNull();
    expect(type("Employment\nWe are an early stage startup")).toBeNull();
    expect(jobType("Temporal Workflow Engineer", null, "")).toBeNull();
    expect(jobType("Contract Manager", null, "")).toBeNull();
  });
});

describe("jobs open to more than one level", () => {
  const level = (title: string, post: string) => jobSeniority(title, { years: yearsAsked(post) });
  it("has none where a degree stands in for the years", () => {
    expect(
      level("Therapist", "2 years of care experience OR an Associate's degree in Respiratory Care"),
    ).toBeNull();
    expect(
      level(
        "Outside Sales Representative",
        "A degree with at least 1 year of related experience OR 3-4 years of related sales experience",
      ),
    ).toBeNull();
    expect(level("Technician", "RVT preferred 3 years of experience in a clinic")).toBe("mid");
  });
  it("has none where the post or the title says so", () => {
    const open = "We welcome candidates at various experience levels for this role.";
    expect(level("DFT Engineer", `8+ years of experience in DFT. ${open}`)).toBeNull();
    expect(level("Assistant, Associate or Full Professor", "3 years of experience")).toBeNull();
    expect(level("Director and Associate Professor", "")).toBe("director");
  });
});

describe("a stored job's level and type", () => {
  const flags = readFlags({ remote: true, evergreen: false, employmentType: null });
  const job = { ext: "1", title: "Nurse", level: levelCode("mid"), flags, minYears: 0 };
  it("drops the old rule's guess for a Workday job, not what a board said", () => {
    expect(levelNow(job)).toBe(levelCode("mid"));
    const workday = { ...job, ext: "acme/careers/job/Reno/Nurse_R1" };
    expect(levelNow(workday)).toBe(LEVEL_UNSTATED);
    expect(levelNow({ ...workday, minYears: 3 })).toBe(levelCode("mid"));
    expect(levelNow({ ...workday, minYears: 5 })).toBe(levelCode("senior"));
  });
  it("fills a type from the title and keeps the other flags", () => {
    const now = flagsNow({ title: "Nursing Intern", flags });
    expect(employmentTypeOf(now)).toBe("internship");
    expect(now & 1).toBe(1);
  });
  it("stay as they are when a later build reads them again", () => {
    const titles = ["Nurse", "Associate Veterinarian", "Senior Buyer", "Ausbildung Koch (m/w/d)"];
    for (const title of titles)
      for (const ext of ["1", "acme/careers/job/Reno/Nurse_R1"])
        for (const level of [null, "junior", "mid", "senior"] as const) {
          const stored = { ...job, title, ext, level: levelCode(level) };
          const once = { ...stored, ...labelsNow(stored) };
          expect(labelsNow(once), `${title} ${ext} ${level}`).toEqual(labelsNow(stored));
        }
  });
  // Stored jobs get new rules only from a whole index build, which a new RULES_VERSION starts (match-index.ts). When
  // this fails, raise it and put it here with the new hash; the hash alone when no stored job's level or type can
  // change (the years a post asks for, say).
  it("are worked out again when their rules change: RULES_VERSION goes up with them", () => {
    const code = ["store/labels", "match/level", "facts/job-type", "job-titles/translate"];
    const words = ["de", "es", "fr", "it", "nl", "pt", "ru", "sv"];
    const rules = createHash("sha256");
    for (const file of [
      ...code.map((name) => `src/features/jobs/lib/${name}.ts`),
      ...words.map((name) => `src/data/job-titles/${name}.json`),
    ])
      rules.update(readFileSync(file, "utf8").replace(/^\s*\/\/.*$|\s+/gm, ""));
    expect([RULES_VERSION, rules.digest("hex").slice(0, 16)]).toEqual([3, "d4a48656814b62a7"]);
  });
});
