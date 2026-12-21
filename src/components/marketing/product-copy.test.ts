import { describe, expect, it } from "vitest";
import { formatFor } from "@/i18n/intl";
import { englishMessages } from "@/i18n/messages";
import { RELATED, RESUME_BUILDER_PAGE, TRACKER_PAGE, type SeoPage } from "@/content/pages";
import { productMeta, relatedLinks, type ProductPage, type RelatedKey } from "./product-copy";

const { product } = englishMessages();
const format = formatFor("en");

const PAGES: [ProductPage, SeoPage][] = [
  ["builder", RESUME_BUILDER_PAGE],
  ["tracker", TRACKER_PAGE],
];

describe("product page copy in English", () => {
  it.each(PAGES)("titles and describes %s as llms.txt and the sitemap do", (page, seo) => {
    const { title, absoluteTitle, description } = seo;
    expect(productMeta(product, format, page)).toEqual({
      title,
      ...(absoluteTitle ? { absoluteTitle } : {}),
      description,
    });
  });

  it("words each related link as pages.ts does", () => {
    const keys = Object.keys(product.related) as RelatedKey[];
    expect(relatedLinks(product.related, format, (path) => path, keys)).toEqual(
      keys.map((key) => RELATED[key]),
    );
  });
});
