import { existsSync, readdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { contentLangOf } from "@/i18n/languages";
import { checkScamFlags } from "@/features/tools/lib/scam/flags";
import { HUB_TOOLS, LOCAL_TOOLS } from "@/content/free-tools";
import { isServed } from "@/content/pages";
import { finds } from "./tool-finder";
import { ToolsPage } from "./tools-page";
import { TOOL_SETS } from "./tool-sets";

vi.mock("./site-nav", () => ({ SiteNav: () => null }));

const page = async () => renderToStaticMarkup(await ToolsPage());

it("lists every free tool the site serves, each once", async () => {
  const links = [...(await page()).matchAll(/href="([^"]+)"/g)].map((match) => match[1]!);
  expect(new Set(links).size).toBe(links.length);
  for (const { page } of HUB_TOOLS) {
    expect(isServed(page)).toBe(true);
    expect(links).toContain(page.path);
  }
});

it("has its own drawing for every tool, all from one picture", async () => {
  const drawn = [
    ...(await page()).matchAll(/background-image:url\(([^)]+)\)[^"]*?position:([^"; ]+)/g),
  ];
  expect(drawn.length).toBeGreaterThan(15);
  expect(new Set(drawn.map(([, file]) => file))).toEqual(new Set(["/board/tool-set-all.webp"]));
  expect(new Set(drawn.map(([, , at]) => at)).size).toBe(drawn.length);
});

// Red after a drawing is added or removed: run node scripts/assets/drawings/tool-sets.mjs.
it("has every drawing in the picture of them all", () => {
  const files = readdirSync("public/board/tools").map((file) => file.replace(".webp", ""));
  expect([...TOOL_SETS.all]).toEqual(files.sort());
  expect(existsSync("public/board/tool-set-all.webp")).toBe(true);
  expect(existsSync("public/board/tool-set-pro.webp")).toBe(true);
});

it("explains Otto Jobs in an AI app where the tool's own link leads", async () => {
  const html = await page();
  expect(html).toContain('href="#mcp"');
  expect(html).toContain('id="mcp"');
  expect(html).toContain("/api/mcp");
});

it("finds a tool by its name or by other words for it, with or without accents", () => {
  const tool = { name: "Is this job a scam?", text: "Paste a job post.", find: "fake fraud" };
  expect(finds(tool, "scam")).toBe(true);
  expect(finds(tool, "fak job")).toBe(true);
  expect(finds(tool, "salary")).toBe(false);
  expect(finds({ name: "Interview emails", text: "", find: "" }, "ai")).toBe(false);
  expect(finds({ name: "Verificador de currículo", text: "", find: "" }, "curriculo")).toBe(true);
});

it.each(LOCALES)("says only what is true in %s", async (locale) => {
  const t = await loadMessages(locale, "boardTools");
  // The message on the scam card really has the three signs marked in it, as the tool reads this language.
  const message = t.preview.scam.text.replace(/<\/?b>/g, "");
  const lang = contentLangOf(locale);
  expect(checkScamFlags(message, lang!).map(({ flag }) => flag)).toEqual([
    "money",
    "chat",
    "noInterview",
  ]);
  // Every word offered after an empty search finds something.
  const tools = Object.values(t.tools);
  for (const word of Object.values(t.try))
    expect(
      tools.some((tool) => finds(tool, word)),
      word,
    ).toBe(true);
  for (const { text } of LOCAL_TOOLS[locale] ?? []) expect(text).not.toMatch(/\{\w+\}/);
});
