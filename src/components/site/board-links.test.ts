import { expect, it } from "vitest";
import { boardNav } from "./board-links";

it("leads to the job board in the page's own language, Tools last", async () => {
  const english = await boardNav("en");
  expect(english.links.map((link) => [link.label, link.href])).toEqual([
    ["Jobs", "/"],
    ["Companies", "/companies"],
    ["Salaries", "/salaries"],
    ["Map", "/map"],
    ["Tools", "/free-tools"],
  ]);
  const german = await boardNav("de");
  expect(german.home).toBe("/de");
  expect(german.links.at(-1)).toEqual({ href: "/de/free-tools", label: "Tools" });
  for (const { href } of german.links) expect(href).toMatch(/^\/de(?:\/|$)/);
});
