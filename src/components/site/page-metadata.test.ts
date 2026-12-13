import { describe, expect, it } from "vitest";
import { BRAND } from "@/config/brand";
import { pageMetadata } from "./page-metadata";

describe("pageMetadata", () => {
  const meta = pageMetadata({
    title: "Pricing",
    description: "What Free and Pro include.",
    path: "/pricing",
  });

  it("leaves the page title to the root template and sets the canonical URL", () => {
    expect(meta.title).toBe("Pricing");
    expect(meta.description).toBe("What Free and Pro include.");
    expect(meta.alternates?.canonical).toBe("/pricing");
  });

  it("restates the site-wide Open Graph fields that a page-level openGraph would drop", () => {
    expect(meta.openGraph).toMatchObject({
      type: "website",
      siteName: BRAND.name,
      locale: "en_US",
      url: "/pricing",
      title: `Pricing · ${BRAND.name}`,
      description: "What Free and Pro include.",
      images: [{ url: "/opengraph-image", type: "image/png" }],
    });
  });

  it("leaves out what share cards don't need: the image's size and alt, and other locales", () => {
    const [image] = meta.openGraph?.images as Record<string, unknown>[];
    for (const key of ["width", "height", "alt"]) expect(image).not.toHaveProperty(key);
    const es = pageMetadata({
      title: "Precios",
      description: "Planes.",
      path: "/pricing",
      locale: "es",
      locales: ["en", "es"],
    });
    expect(es.openGraph).not.toHaveProperty("alternateLocale");
    expect(es.alternates?.languages).toMatchObject({ en: "/pricing", es: "/es/pricing" });
  });

  it("uses an absolute title as is, for the home page", () => {
    const home = pageMetadata({
      title: "Free resume checker",
      description: "Home.",
      path: "/",
      absoluteTitle: true,
    });
    expect(home.title).toEqual({ absolute: "Free resume checker" });
    expect(home.openGraph?.title).toBe("Free resume checker");
  });

  // X falls back to og:*; an empty images list stops Next copying og:image into twitter:image.
  it("gives every page a large Twitter card that reuses the Open Graph title, text and image", () => {
    expect(meta.twitter).toEqual({ card: "summary_large_image", images: [] });
  });

  it("is indexable unless asked, and a noindex page still lets links be followed", () => {
    expect(meta.robots).toBeUndefined();
    const signIn = pageMetadata({
      title: "Sign in",
      description: "Sign in.",
      path: "/login",
      noindex: true,
    });
    expect(signIn.robots).toEqual({ index: false, follow: true });
    expect(signIn.alternates?.canonical).toBe("/login");
  });

  it("gives every page its own image object", () => {
    const other = pageMetadata({ title: "Terms", description: "Terms.", path: "/terms" });
    expect(other.openGraph?.images).not.toBe(meta.openGraph?.images);
    expect(other.openGraph?.images).toEqual(meta.openGraph?.images);
  });
});
