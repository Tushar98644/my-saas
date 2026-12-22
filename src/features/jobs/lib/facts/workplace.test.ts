import { describe, expect, it } from "vitest";
import { parseGreenhouse } from "../read/parsers/greenhouse";
import { placed } from "../read/parsers/shared";
import { namesSay, remoteNow, workplaceLabel, workplaceOf } from "./workplace";

const job = (title: string, location = "Berlin", text = "", remote = false) =>
  workplaceOf({ title, location, text, remote, occupation: null });

describe("workplace", () => {
  it.each([
    // Words that name the work, not where it's done.
    ["Remote Sensing Scientist", "Boulder, CO", null],
    ["Hybrid Cloud Architect", "Rome", null],
    ["Hybrid OR Surgical Technologist", "Sugar Land", null],
    ["Virtual Assistant", "Manila", null],
    ["Buyer", "Sunnyvale Home Office", null],
    // Truck drivers' "remote" is a region; a recruiter of drivers may sit at home.
    ["CDL-A Truck Driver", "Remote", null],
    ["Truck Driver Recruiter", "Remote", "remote"],
    // At home between visits, or with the thing in hand.
    ["Gas Engineer - Harrow", "UK Homebased", null],
    ["Regulatory Lead", "Japan - Homebased", "remote"],
    ["Remote Patient Monitoring Nurse", "Tampa", null],
    ["HR Administrator, Onsite", "Remote", "onsite"],
    ["Quality Foreman (On site)", "Getafe", "onsite"],
    ["Remote Project Manager", "Austin, TX", "remote"],
    ["Analyst", "US_Remote", "remote"],
    ["Analyst (no remote)", "Paris", "onsite"],
    // A choice of the two, and some days a week, are hybrid.
    ["Engineer (Hybrid or Remote)", "Remote", "hybrid"],
    ["Physician, 4 days in clinic, 1 day remote", "Houston", "hybrid"],
    ["エンジニア/リモート可", "東京都", "hybrid"],
    ["エンジニア/フルリモート", "東京都", "remote"],
    ["Comptable (Télétravail complet possible)", "Brest", "remote"],
  ])("%s @ %s: %s", (title, location, at) => {
    expect(namesSay({ title, location })).toBe(at);
  });

  it.each([
    ["Work model: Hybrid, 3 days in the office", "hybrid"],
    ["2 Tage pro Woche Homeoffice", "hybrid"],
    ["This is a fully remote role.", "remote"],
    ["This role is fully on-site in Killarney.", "onsite"],
    ["You will build hybrid cloud platforms for remote sites.", null],
    ["Hybrid work may be possible for eligible roles.", null],
    ["This is not a remote position.", "onsite"],
    ["Feel good at work: on-site doctor and gym", null],
    // A field's value on its own line, and the board's own French form.
    ["Working Arrangement\nHybrid\nDepartment\nFinance", "hybrid"],
    ["Télétravail possible\nOui\nManagement\nNon", "hybrid"],
    ["Télétravail possible\nNon\nManagement\nNon", "onsite"],
    ["Benefits\nFully remote\nPaid leave", "remote"],
    ["We offer 3 remote days per week.", "hybrid"],
    ["This is a hybrid role. Pay varies depending on skills.", "hybrid"],
    ["Hybrid work depending on the team.", null],
    // Two jobs in one, a kind of search, hours a week: no workplace.
    ["This role is a hybrid between sales and support.", null],
    ["Retrieval (hybrid search, reranking) for our agents", null],
    ["Shift: 5 days per week at 7.25 hours a day", null],
    ["Thanks for reading. #LI-Hybrid", "hybrid"],
    ["Onsite at our office; remote or hybrid work will not be considered.", "onsite"],
    ["Fully remote work is not available from outside Spain.", null],
  ])("the post %s: %s", (text, at) => {
    expect(job("Analyst", "Berlin", text)).toBe(at);
  });

  it("refuses a feed's remote only when the post says otherwise of the job itself", () => {
    expect(job("Analyst", "", "We offer hybrid working.", true)).toBe("remote");
    expect(job("Analyst", "", "This is a hybrid role based in Leeds.", true)).toBe("hybrid");
    expect(job("Analyst", "", "Location: remote or hybrid", true)).toBe("remote");
    expect(job("Analyst", "Onsite · Leeds", "This is a hybrid role in Leeds.")).toBe("hybrid");
    expect(job("Analyst", "Onsite · Leeds", "We offer hybrid working.")).toBe("onsite");
  });

  it.each([
    ["OnSite", "Onsite"],
    ["Partially Remote", "Hybrid"],
    ["Distansarbete", "Remote"],
    ["In Office", "Onsite"],
    ["Nonremote", null],
    ["Office or Home", null],
    ["Not remote", null],
  ])("a board's field %s: %s", (field, label) => {
    expect(workplaceLabel(field)).toBe(label);
  });

  it("reads a company's own yes or no field, where a no may still be hybrid", () => {
    const of = (name: string, value: unknown) =>
      parseGreenhouse(
        {
          jobs: [
            {
              id: 1,
              title: "Analyst",
              absolute_url: "https://example.com/1",
              location: { name: "Leeds" },
              metadata: [{ name, value }],
            },
          ],
        },
        "Example",
      )[0];
    expect(of("Remote", true)?.remote).toBe(true);
    expect(of("Remote", false)?.location).toBe("Leeds");
    expect(of("Open to remote", true)?.remote).toBe(false);
    expect(of("Workplace Type", "Hybrid")?.location).toBe("Hybrid · Leeds");
  });

  it("reads a stored job's remote mark again from its title and place", () => {
    const of = (title: string, location: string, stored: boolean) =>
      remoteNow({ title, location }, stored);
    expect(of("Backend Engineer", "Berlin", true)).toBe(true);
    expect(of("Backend Engineer", "Hybrid - Berlin", true)).toBe(false);
    expect(of("Backend Engineer (Remote)", "Berlin", false)).toBe(true);
    expect(of("Backend Engineer", "Berlin", false)).toBe(false);
  });

  it("puts the board's field first, and believes it over the places' words", () => {
    expect(placed("hybrid", ["Remote", "Berlin"])).toEqual({
      location: "Hybrid · Remote · Berlin",
      remote: false,
    });
    expect(placed(null, ["Remote", "Berlin"]).remote).toBe(true);
  });
});
