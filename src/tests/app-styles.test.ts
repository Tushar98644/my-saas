// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { expect, it } from "vitest";
import { fileOf } from "@/lean/app/graph";

const SRC = path.join(process.cwd(), "src");
const APP = path.join(SRC, "app");
const DRAWN =
  /^(page|layout|loading|error|not-found|template|default|global-error|global-not-found)\.tsx$/;
const IMPORT =
  /(?:^|\n)\s*(?:import|export)\s+(type\s)?[^;"'()]*?from\s*["']([^"']+)["']|\bimport\s*\(?\s*["']([^"']+)["']/g;

// Every file the pages Next.js draws import, at once or later. A layout with no page.tsx below it is a light page's.
function appFiles(): Set<string> {
  const files = readdirSync(APP, { recursive: true, encoding: "utf8" })
    .filter((file) => DRAWN.test(path.basename(file)))
    .map((file) => path.join(APP, file));
  const pages = files.filter((file) => path.basename(file) === "page.tsx");
  const found = new Set(
    files.filter((file) => pages.some((page) => page.startsWith(`${path.dirname(file)}/`))),
  );
  for (const file of found)
    for (const [, type, from, plain] of readFileSync(file, "utf8").matchAll(IMPORT)) {
      const next = type ? null : fileOf((from ?? plain)!, file);
      if (next) found.add(next);
    }
  return found;
}

it("the app's stylesheet reads every file the app draws from (globals.css, @source not)", async () => {
  const css = readFileSync(path.join(APP, "globals.css"), "utf8");
  const { root, sources } = await compile(css, { base: APP, onDependency: () => {} });
  if (!root || root === "none") throw new Error("globals.css names no source folder");
  const scanner = new Scanner({ sources: [{ ...root, negated: false }, ...sources] });
  scanner.scan();
  const read = new Set(scanner.files.map((file) => path.resolve(file)));

  const files = [...appFiles()];
  const named = (file: string) => path.relative(SRC, file);
  expect(files.map(named)).toContain("features/human-check/components/human-check.tsx");
  // The .ts files of content and lean hold words and addresses, no classes.
  const plain = /^(content|lean)\/.*\.ts$/;
  expect(files.filter((file) => !read.has(file) && !plain.test(named(file))).map(named)).toEqual(
    [],
  );
});
