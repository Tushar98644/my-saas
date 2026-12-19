import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { displayItalic } from "./display-italic";

type FontCall = {
  family: string;
  options: { style?: string | string[]; variable?: string; fallback?: string[] };
};

const calls = vi.hoisted(() => [] as FontCall[]);

vi.mock("next/font/google", () => {
  const font =
    (family: string) =>
    (options: FontCall["options"] = {}) => {
      calls.push({ family, options });
      return {
        className: `face-${[options.style ?? "normal"].flat().join("-")}`,
        variable: options.variable ?? "",
        style: { fontFamily: family },
      };
    };
  return {
    EB_Garamond: font("EB Garamond"),
    Geist: font("Geist"),
    Geist_Mono: font("Geist Mono"),
    Inter: font("Inter"),
    Newsreader: font("Newsreader"),
  };
});

const styles = (call: FontCall | undefined) => [call?.options.style ?? "normal"].flat();
const ems = (html: string) => html.match(/<em [^>]*>/g) ?? [];

describe("a heading's stressed phrase", () => {
  it("leaves Garamond's italic out of the app's own fonts", async () => {
    await import("@/components/site/site-fonts");
    const root = calls.find((call) => call.options.variable === "--font-garamond");
    expect(root?.family).toBe("EB Garamond");
    expect(styles(root)).toEqual(["normal"]);
  });

  it("loads no italic face: each heading's phrase takes the site-v2 class", async () => {
    const [{ default: Builder }, { default: Tracker }] = await Promise.all([
      import("../resume-builder/page"),
      import("../job-application-tracker/page"),
    ]);
    expect(calls.filter((call) => styles(call).includes("italic"))).toEqual([]);
    for (const node of [await Builder(), await Tracker()]) {
      const found = ems(renderToStaticMarkup(node));
      expect(found.length).toBeGreaterThan(0);
      for (const em of found) expect(em).toContain(displayItalic.className);
    }
  });

  it("is drawn by the site-v2 stylesheet, upright", () => {
    const css = readFileSync(
      fileURLToPath(new URL("../../../../components/site-v2/site-v2.css", import.meta.url)),
      "utf8",
    );
    const rule = css.match(new RegExp(`\\.site-v2 \\.${displayItalic.className} \\{([^}]*)\\}`));
    expect(rule?.[1]).toContain("font-style: normal");
  });
});
