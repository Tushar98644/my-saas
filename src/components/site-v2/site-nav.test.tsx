import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { useSignedIn } from "@/components/site/use-account-link";
import { localizer } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { BOARD_PATHS, SEO_PATHS } from "@/lib/seo-pages/paths";
import { SiteNav } from "./site-nav";

vi.mock("@/components/site/use-account-link", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/site/use-account-link")>()),
  useSignedIn: vi.fn(() => false),
}));

const nav = async (locale: "en" | "de" = "en") => renderToStaticMarkup(await SiteNav({ locale }));

beforeEach(() => {
  vi.mocked(useSignedIn).mockReturnValue(false);
});

describe("the public pages' nav", () => {
  it("links the job board's pages and pricing, with Sign in and the resume check", async () => {
    const html = await nav();
    const main = html.slice(html.indexOf('<nav aria-label="Main"'), html.indexOf("</nav>"));
    for (const [name, label] of [
      ["jobs", "Jobs"],
      ["companies", "Companies"],
      ["salaries", "Salaries"],
      ["map", "Map"],
      ["tools", "Tools"],
    ] as const)
      expect(main).toContain(`href="${BOARD_PATHS[name]}">${label}<`);
    expect(html).toMatch(new RegExp(`href="${BOARD_PATHS.pricing}"[^>]*>Pricing<`));
    expect(html).toMatch(new RegExp(`href="${BOARD_PATHS.signIn}[^"]*"[^>]*>Sign in<`));
    expect(html).toMatch(/href="\/studio"[^>]*>Add my resume</);
    expect(html).toMatch(
      new RegExp(`<a [^>]*href="${BOARD_PATHS.jobs}"[^>]*><img [^>]*alt=""[^>]*/?>Otto Sensei</a>`),
    );
  });

  it("keeps the phone menu closed and named, with no theme switch while the site is light only", async () => {
    const html = await nav();
    const [, panel] = /aria-controls="([^"]+)"/.exec(html) ?? [];
    expect(panel).toBeTruthy();
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(new RegExp(`<div id="${panel}" hidden=""`));
    expect(html).toContain('<span class="sr-only">Menu</span>');
    expect(html).not.toMatch(/theme/i);
  });

  it("shows Dashboard instead of Sign in once signed in", async () => {
    vi.mocked(useSignedIn).mockReturnValue(true);
    const html = await nav();
    expect(html).toMatch(/href="\/dashboard"[^>]*>Dashboard</);
    expect(html).not.toContain("Sign in");
    expect(html).not.toContain('href="/studio"');
  });

  it("speaks the page's language and links its own pages", async () => {
    const html = await nav("de");
    const href = localizer("de", await publishedPages("de"));
    expect(html).toContain(">Unternehmen<");
    expect(html).toContain(`href="${href(SEO_PATHS.freeTools)}"`);
    expect(html).toContain(`href="${href(ROUTES.pricing)}"`);
    expect(html).toContain(">Lebenslauf hinzufügen<");
  });
});
