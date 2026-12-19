import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { contentLangOf } from "@/lib/i18n/languages";
import { checkScamFlags } from "@/lib/scam/flags";
import { HUB_TOOLS, LOCAL_TOOLS } from "@/lib/seo-pages/free-tools";
import { isServed } from "@/lib/seo-pages/pages";
import { finds } from "./tool-finder";
import { ToolsPage } from "./tools-page";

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

it("has a drawing for every tool", async () => {
  const art = [...(await page()).matchAll(/src="(\/board\/tools\/[^"]+)"/g)].map((m) => m[1]!);
  expect(art.length).toBeGreaterThan(15);
  expect(new Set(art).size).toBe(art.length);
  for (const file of art) expect(existsSync(`public${file}`), file).toBe(true);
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
