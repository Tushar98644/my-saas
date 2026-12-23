import { afterEach, describe, expect, it } from "vitest";
import { SAVED_VERSIONS } from "@/config/plans";
import { resume } from "@/features/resume/lib/test-helpers";
import {
  addVersion,
  capVersions,
  CONFLICT_VERSION_NAMES,
  newVersion,
  setVersionPlan,
  versionToDrop,
  type ResumeVersion,
} from "./history";

const cv = resume("CV", 1_000);
const named = (name: string) => newVersion(cv, name, 1_000);
const kept = (name: string) => newVersion(cv, name, 1_000, true);
const names = (versions: readonly ResumeVersion[]) => versions.map(({ name }) => name);

// Newest first, as the store keeps them.
const list = (count: number) => Array.from({ length: count }, (_, i) => named(`v${count - i}`));

afterEach(() => setVersionPlan(null));

describe("versions kept of one resume", () => {
  it("keeps a visitor's and Free's number, and Pro's while the plan isn't known", () => {
    const add = (count: number) =>
      list(count).reduceRight<ResumeVersion[]>((held, version) => addVersion(held, version), []);
    expect(add(30)).toHaveLength(SAVED_VERSIONS.pro);
    setVersionPlan("free");
    expect(names(add(7))).toEqual(["v7", "v6", "v5", "v4", "v3"]);
    setVersionPlan("pro");
    expect(add(30)).toHaveLength(SAVED_VERSIONS.pro);
  });

  it("never drops a named version for one kept automatically, however often that happens", () => {
    setVersionPlan("free");
    let held = list(SAVED_VERSIONS.free);
    for (let i = 0; i < 4; i++) held = addVersion(held, kept(`Before restoring ${i}`));
    expect(names(held)).toEqual(["Before restoring 3", "v5", "v4", "v3", "v2", "v1"]);
    // The form names the one a save takes away, and only named ones count against the plan.
    expect(versionToDrop(held)?.name).toBe("v1");
    held = addVersion(held, named("v6"));
    expect(names(held)).toEqual(["v6", "Before restoring 3", "v5", "v4", "v3", "v2"]);
    expect(names(addVersion(held, kept("Before restoring 4")))).toEqual([
      "Before restoring 4",
      "v6",
      "v5",
      "v4",
      "v3",
      "v2",
    ]);
  });

  it("takes nothing from someone holding more than their plan's number but one for each one named", () => {
    setVersionPlan("free");
    const held = list(12);
    const next = addVersion(held, named("new"));
    expect(names(next)).toEqual(["new", ...names(held.slice(0, -1))]);
  });

  it("keeps the copy that lost a sync conflict beside the named ones, and lets a merge hold them all", () => {
    setVersionPlan("free");
    const lost = kept(CONFLICT_VERSION_NAMES.here);
    const full = addVersion(list(5), lost);
    expect(names(full)).toEqual([lost.name, "v5", "v4", "v3", "v2", "v1"]);
    expect(names(addVersion(full, kept("Before restoring")))).toContain(lost.name);
    expect(names(addVersion(full, named("new")))).toContain(lost.name);

    const pro = [kept("Before restoring"), ...list(SAVED_VERSIONS.pro)];
    expect(capVersions([...pro])).toEqual(pro);
    const many = [kept("newest"), ...list(SAVED_VERSIONS.pro), ...Array(9).fill(lost)];
    expect(names(capVersions(many)).filter((name) => name.startsWith("v"))).toHaveLength(
      SAVED_VERSIONS.pro,
    );
  });
});
