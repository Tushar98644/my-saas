import { afterEach, describe, expect, it, vi } from "vitest";
import { setRootLang } from "@/i18n/testing";
import { generateStaticParams as rootParams } from "../layout";

vi.mock("next/font/google", () => {
  const font = () => () => ({ className: "face", variable: "", style: { fontFamily: "serif" } });
  return {
    EB_Garamond: font(),
    Geist: font(),
    Geist_Mono: font(),
    Inter: font(),
    Newsreader: font(),
  };
});

afterEach(() => setRootLang("en"));

// /es/pricing in Spanish, with every language's address in its head, moved with the page to
// src/lean/pages/pricing.test.ts.
describe("a translated page", () => {
  it("prerenders every language", () => {
    expect(rootParams()).toEqual(["en", "es", "pt-br", "fr", "de"].map((lang) => ({ lang })));
  });
});

// Every comparison in every language (the guide section, P5) moved with the pages to src/lean/pages/compare.test.ts.
