import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { rebuildMatchIndex, readStoredCounts } from "./match-index";
import rawVectors from "./occupations/vectors.json";
import { saveJobs, syncBoards } from "./store";
import { noteTitles, readTitleVectors, waitingTitles, type TitleVectorRow } from "./title-vectors";
import { parseTitleVectorsStep, runTitleVectorsStep } from "./title-vectors-ci";

const NOW = Date.UTC(2026, 11, 12, 6);
const DAY = 24 * 60 * 60 * 1_000;
const SOFTWARE = "15-1252.00";
const dir = mkdtempSync(path.join(tmpdir(), "title-vectors-ci-"));
const file = (name: string) => path.join(dir, name);

// An occupation's 256 int8 values in base64, as scripts/matching/title-vectors.py writes a title's.
function encoded(code: string): string {
  const data = rawVectors as { codes: string[]; vectors: string };
  const at = data.codes.indexOf(code) * 256;
  return Buffer.from(data.vectors, "base64")
    .subarray(at, at + 256)
    .toString("base64");
}

const row = (key: string): TitleVectorRow => [key, encoded(SOFTWARE), [SOFTWARE], [0.9]];

// The file scripts/matching/title-vectors.py embed writes.
function vectorsFile(name: string, vectors: unknown[]): string {
  writeFileSync(file(name), JSON.stringify({ dims: 256, vectors }));
  return file(name);
}

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("title vectors on the runner", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("reads the workflow's steps, with the route's limits", () => {
    expect(parseTitleVectorsStep(["waiting", "w.json", "--limit", "2000"])).toEqual({
      step: "waiting",
      out: "w.json",
      limit: 2_000,
    });
    expect(parseTitleVectorsStep(["waiting", "--limit", "9000", "w.json"])).toMatchObject({
      limit: 5_000,
    });
    expect(parseTitleVectorsStep(["waiting", "w.json"])).toMatchObject({ limit: 5_000 });
    expect(parseTitleVectorsStep(["waiting", "w.json", "--limit", "-3"])).toMatchObject({
      limit: 5_000,
    });
    expect(parseTitleVectorsStep(["save", "v.json"])).toEqual({ step: "save", file: "v.json" });
    expect(parseTitleVectorsStep(["rebuild"])).toEqual({ step: "rebuild" });
    expect(parseTitleVectorsStep(["rebuild", "--full"])).toEqual({ step: "rebuild", full: true });
    for (const wrong of [
      [],
      ["waiting"],
      ["waiting", "w.json", "--limit"],
      ["save"],
      ["save", "v.json", "--limit", "5"],
      ["rebuild", "extra"],
      ["embed", "x"],
    ]) {
      expect(parseTitleVectorsStep(wrong)).toBeNull();
    }
  });

  it("lists the waiting titles for title-vectors.py and saves what it sends back", async () => {
    const db = await getDb();
    await noteTitles(db, ["backend engineer", "support engineer"], NOW);
    await noteTitles(db, ["registered nurse"], NOW + DAY);

    const listed = await runTitleVectorsStep(
      db,
      { step: "waiting", out: file("waiting.json"), limit: 2 },
      NOW,
    );
    expect(listed).toBe("2 titles waiting");
    const { keys } = JSON.parse(readFileSync(file("waiting.json"), "utf8")) as { keys: string[] };
    expect(keys).toEqual(await waitingTitles(db, 2));
    expect(keys[0]).toBe("registered nurse");

    // A key nobody waits for is left out, as the route leaves it out.
    const saved = await runTitleVectorsStep(
      db,
      { step: "save", file: vectorsFile("v.json", [...keys, "never asked for"].map(row)) },
      NOW,
    );
    expect(saved).toBe("2 titles saved");
    expect(await waitingTitles(db, 10)).toEqual(
      ["backend engineer", "support engineer"].filter((key) => !keys.includes(key)),
    );
    expect([...(await readTitleVectors(db, keys)).keys()].sort()).toEqual([...keys].sort());

    await runTitleVectorsStep(db, { step: "waiting", out: file("waiting.json"), limit: 2 }, NOW);
    await runTitleVectorsStep(
      db,
      { step: "save", file: vectorsFile("v.json", (await waitingTitles(db, 2)).map(row)) },
      NOW,
    );
    expect(
      await runTitleVectorsStep(db, { step: "waiting", out: file("waiting.json"), limit: 2 }, NOW),
    ).toBe("0 titles waiting");
    expect(JSON.parse(readFileSync(file("waiting.json"), "utf8"))).toEqual({ keys: [] });
  });

  it("saves nothing from a file title-vectors.py didn't write", async () => {
    const db = await getDb();
    await noteTitles(db, ["backend engineer", "support engineer"], NOW);
    const bad = vectorsFile("bad.json", [
      row("backend engineer"),
      ["support engineer", "not base64", [], []],
    ]);
    await expect(runTitleVectorsStep(db, { step: "save", file: bad }, NOW)).rejects.toThrow(
      /isn't what title-vectors\.py writes at vectors\.1\.1/,
    );
    expect(await waitingTitles(db, 10)).toHaveLength(2);
  });

  it("rebuilds the match index and counts the way the site did", async () => {
    const db = await getDb();
    expect(await readStoredCounts(db)).toBeNull();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [
        {
          externalId: "1",
          company: "Acme",
          title: "Backend Engineer",
          location: "Berlin, Germany",
          remote: false,
          employmentType: "full_time",
          postedAt: NOW - DAY,
          validThrough: null,
          url: "https://job-boards.greenhouse.io/acme/jobs/1",
          text: "Build services in Go and PostgreSQL on Kubernetes.",
        },
      ],
      NOW,
      { snapshot: true },
    );
    const done = await runTitleVectorsStep(db, { step: "rebuild" }, NOW);
    const indexed = await rebuildMatchIndex(db, NOW);
    expect(indexed).toBeGreaterThan(0);
    // The first build reads every job.
    expect(done).toMatch(
      new RegExp(
        `^Rebuilt the match index and counts: ${indexed} jobs in the index; every job read \\(full build\\)`,
      ),
    );
    expect(await readStoredCounts(db)).not.toBeNull();
  });
});
