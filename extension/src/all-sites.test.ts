import { describe, expect, it } from "vitest";
import { manifestCovers, scoutScript, SCOUT_ID, syncScout } from "./all-sites";
import type { RegisteredScript } from "./chrome";

const ORIGIN = "https://www.ottosensei.com";

function fakeChrome(granted: boolean, registered: RegisteredScript[] = []) {
  const calls: string[] = [];
  let scripts = [...registered];
  const api = {
    permissions: { contains: async () => granted } as never,
    scripting: {
      getRegisteredContentScripts: async () => scripts,
      registerContentScripts: async (added: RegisteredScript[]) => {
        calls.push("register");
        scripts = [...scripts, ...added];
      },
      unregisterContentScripts: async () => {
        calls.push("unregister");
        scripts = [];
      },
    } as never,
  };
  return { api, calls, scripts: () => scripts };
}

describe("the every-site scout", () => {
  it("is registered for every https page but Otto's own, in every frame, across restarts", async () => {
    const chrome = fakeChrome(true);
    expect(await syncScout(chrome.api, ORIGIN)).toBe(true);
    expect(chrome.scripts()).toEqual([
      {
        id: SCOUT_ID,
        matches: ["https://*/*"],
        excludeMatches: [`${ORIGIN}/*`],
        js: ["scout.js"],
        runAt: "document_idle",
        allFrames: true,
        persistAcrossSessions: true,
      },
    ]);
  });

  it("is left alone when already there, replaced when it changed, removed with the permission", async () => {
    const same = fakeChrome(true, [scoutScript(ORIGIN)]);
    await syncScout(same.api, ORIGIN);
    expect(same.calls).toEqual([]);

    const older = fakeChrome(true, [{ ...scoutScript(ORIGIN), js: ["old.js"] }]);
    await syncScout(older.api, ORIGIN);
    expect(older.calls).toEqual(["unregister", "register"]);

    const removed = fakeChrome(false, [scoutScript(ORIGIN)]);
    expect(await syncScout(removed.api, ORIGIN)).toBe(false);
    expect(removed.calls).toEqual(["unregister"]);

    const never = fakeChrome(false);
    await syncScout(never.api, ORIGIN);
    expect(never.calls).toEqual([]);
  });

  it("leaves to the manifest's own script only the pages it runs on", () => {
    expect(
      manifestCovers("https://jobs.lever.co/acme/6ed76ce8-4156-4b60-b120-403538bd66cd", false),
    ).toBe(true);
    expect(manifestCovers("https://apply.workable.com/huggingface/j/2F83B48969/", false)).toBe(
      true,
    );
    expect(manifestCovers("https://www.linkedin.com/jobs/view/4471319619/", false)).toBe(true);
    expect(manifestCovers("https://in.indeed.com/viewjob?jk=9848b2dc5272bd9c", false)).toBe(true);
    expect(
      manifestCovers("https://acme.wd5.myworkdayjobs.com/en-US/Site/job/Remote/Engineer_R1", false),
    ).toBe(true);
    expect(
      manifestCovers("https://jobs.workable.com/view/kXfYPSCgvxV4fR4YZScQ7v/sales", false),
    ).toBe(false);
    expect(manifestCovers("https://careers.smartrecruiters.com/Acme", false)).toBe(false);
    expect(manifestCovers("https://www.naukri.com/mnjuser/profile", false)).toBe(false);
    expect(
      manifestCovers("https://jobs.lever.co/acme/6ed76ce8-4156-4b60-b120-403538bd66cd", true),
    ).toBe(false);
    expect(
      manifestCovers("https://job-boards.greenhouse.io/embed/job_app?for=acme&token=1", true),
    ).toBe(true);
    expect(manifestCovers("not a link", false)).toBe(false);
  });
});
