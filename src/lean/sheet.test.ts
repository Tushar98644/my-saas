// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { TEST_ASSETS } from "./assets";
import { classesIn, sheetInside } from "./sheet";

const SHEET = "body{margin:0}.jb{color:red}.dn{color:green}.vt td,.xy>.jb{color:blue}";

it("puts a page's own rules, and those a script may need, in place of the linked sheet", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "lean-sheet-"));
  await mkdir(path.join(dir, "_l/a"), { recursive: true });
  await writeFile(path.join(dir, "_l/a/s.00000000.css"), SHEET);
  const scripted = classesIn(SHEET, `p.className="dn"`);
  const inside = await sheetInside({ ...TEST_ASSETS, scripted }, dir);
  await rm(dir, { recursive: true, force: true });
  const page = (head: string) => `<head>${head}</head><p class=jb>$&</p>`;
  const linked = page(`<link rel=stylesheet href=${TEST_ASSETS.css}>`);
  expect(inside(linked)).toBe(page("<style>body{margin:0}.jb{color:red}.dn{color:green}</style>"));
  expect(inside(page(""))).toBe(page(""));
});
