import { describe, expect, it } from "vitest";
import { locationSaysRemote, titleSaysHybrid, titleSaysRemote } from "./workplace";

describe("workplace from the title and place", () => {
  it("reads remote from a title", () => {
    expect(titleSaysRemote("Lead Software Engineer (Remote)")).toBe(true);
    expect(titleSaysRemote("Backend Engineer - 1 Year Contract (Fully Remote)")).toBe(true);
    expect(titleSaysRemote("Recruiter (Based in Europe, Remote)")).toBe(true);
    expect(titleSaysRemote("Remote Sensing Scientist")).toBe(false);
    expect(titleSaysRemote("Remote Pilot")).toBe(false);
    expect(titleSaysRemote("Data Analyst (Hybrid / Remote)")).toBe(false);
    expect(titleSaysRemote("Nurse (On-site, not remote)")).toBe(false);
    expect(titleSaysRemote("Software Engineer")).toBe(false);
  });

  it("reads hybrid from a title, not a hybrid cloud", () => {
    expect(titleSaysHybrid("Principal Software Engineer (Hybrid)")).toBe(true);
    expect(titleSaysHybrid("Data Analyst - Hybrid")).toBe(true);
    expect(titleSaysHybrid("Hybrid Cloud Engineer")).toBe(false);
    expect(titleSaysHybrid("Hybrid Vehicle Technician")).toBe(false);
    expect(titleSaysHybrid(undefined as unknown as string)).toBe(false);
  });

  it("reads remote from a place", () => {
    expect(locationSaysRemote("Remote (United States | Canada)")).toBe(true);
    expect(locationSaysRemote("Remote · Erfurt")).toBe(true);
    expect(locationSaysRemote("Hybrid - Remote, London")).toBe(false);
    expect(locationSaysRemote("London, UK")).toBe(false);
  });
});
