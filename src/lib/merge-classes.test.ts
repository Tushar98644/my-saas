import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { extendTailwindMerge } from "tailwind-merge";
import { expect, it } from "vitest";
import { mergeClasses } from "./merge-classes";

const twMerge = extendTailwindMerge({
  cacheSize: 0,
  extend: { theme: { shadow: ["line", "button", "button-hover", "edge", "lift", "pop"] } },
});

// Every word in the site's code that reads as a class, once per shape ("p-4" stands for "p-5", one long value for all).
function classes(): string[] {
  const found = new Map<string, string>();
  for (const file of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".tsx") || file.endsWith(".test.tsx")) continue;
    const text = readFileSync(path.join("src", file), "utf8");
    for (const [word] of text.matchAll(/(?<=["'`\s:])-?[a-z]+(-[^\s"'`:;{}]+)?(?=["'`\s])/g))
      if (twMerge(`${word} ${word}`) === word)
        found.set(word.replace(/#\w+|\d+(\.\d+)?/g, "9").slice(0, 22), word);
  }
  return [...found.values()];
}

it("settles classes as tailwind-merge does", () => {
  const all = classes();
  const kinds = new Map(all.map((name) => [name.replace(/^-|-?[\d[(].*/g, ""), name]));
  const different: string[] = [];
  for (const one of all)
    for (const other of kinds.values())
      for (const pair of one === other ? [] : [`${one} ${other}`, `${other} ${one}`])
        if (mergeClasses(pair) !== twMerge(pair)) different.push(pair);
  expect(all.length).toBeGreaterThan(400);
  expect(different).toEqual([]);
});

it("keeps classes of other states, and settles the same states in any order", () => {
  expect(mergeClasses("px-4 hover:px-2 max-sm:px-3 p-6")).toBe("hover:px-2 max-sm:px-3 p-6");
  expect(mergeClasses("max-sm:hover:p-1 hover:max-sm:p-2 p-3! p-4")).toBe(
    "hover:max-sm:p-2 p-3! p-4",
  );
  expect(mergeClasses("[&_img]:size-4 [&_img]:size-6 b-row mine")).toBe(
    "[&_img]:size-6 b-row mine",
  );
});
