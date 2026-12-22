/** @jsxImportSource @/lean */
import type { Metadata, Viewport } from "next";
import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { ROOT_VIEWPORT, rootMetadata } from "@/components/site/root-frame";
import { BRAND } from "@/config/brand";
import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { appUrl } from "@/lib/env";
import type { LeanAssets } from "./assets";
import { Fragment, raw, type Html } from "./jsx-runtime";
import { LEAN_LANGS } from "./paths";

// The root layout's metadata under a page's, merged one level deep as Next merges them (src/app/[lang]/layout.tsx).
export async function withRootMetadata(locale: Locale, page: Metadata): Promise<Metadata> {
  const { brand } = await loadMessages(locale, "common");
  const root = rootMetadata(locale, [{ url: "/opengraph-image" }], brand);
  return { ...root, ...page };
}

type Url = string | URL | { url: string | URL };

const urlOf = (value: Url) =>
  typeof value === "string" || value instanceof URL ? value : value.url;
const listOf = <T,>(value: T | readonly T[] | null | undefined): T[] =>
  value === null || value === undefined ? [] : Array.isArray(value) ? [...value] : [value as T];

function titleOf(meta: Metadata): string {
  const { title } = meta;
  if (typeof title === "string") return `${title}${TITLE_SUFFIX}`;
  if (title && "absolute" in title && title.absolute) return title.absolute;
  return BRAND.name;
}

// In the order Next prints them.
const DETECTION_KEYS = ["telephone", "date", "address", "email", "url"] as const;

function themeColor(viewport: Viewport): string | undefined {
  const [first] = listOf(viewport.themeColor);
  return typeof first === "string" ? first : first?.color;
}

// The page behind a link is fetched when a mouse rests on it (about 200 ms), so the click shows it at once. Only pages
// that are the same for everyone, at a plain address: each fetch is a request of ours, and one without a click is lost.
export const PREFETCH_RULES = {
  prefetch: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          {
            not: {
              href_matches: [
                `{/:lang(en|${LEAN_LANGS})}?/:part(api|auth|dashboard|studio|account|login|extension){/*}?`,
                // Any query string; files (a feed, a CSV).
                "/*\\?(.+)",
                "/*.*",
              ],
            },
          },
          { not: { selector_matches: '[rel~="nofollow"], [href^="#"]' } },
        ],
      },
      eagerness: "moderate",
    },
  ],
};
// Added by script, since a phone, which has no hover, would take the same rule as leave to fetch links it merely shows.
const PREFETCH_SCRIPT = `if(matchMedia("(hover:hover)").matches){let s=document.createElement("script");s.type="speculationrules";s.text=${JSON.stringify(
  JSON.stringify(PREFETCH_RULES),
)};document.head.append(s)}`;

// The head the App Router prints for the same metadata (title, description, canonical, every hreflang and
// x-default, og:*, twitter:card, robots, icons), less what search and sharing never read: application-name,
// color-scheme (site.css sets it), next-size-adjust, og:image:type, and the twitter:title and twitter:description
// that Next copies from og:* (X reads og:* when they are missing). JSON-LD is passed in by the page.
export function headTags({
  meta,
  assets,
  scripts = [],
  jsonLd = [],
  viewport = ROOT_VIEWPORT,
}: {
  meta: Metadata;
  assets: LeanAssets;
  scripts?: readonly string[];
  jsonLd?: readonly object[];
  viewport?: Viewport;
}): Html {
  const base = meta.metadataBase ?? new URL(appUrl());
  const abs = (value: Url) => new URL(urlOf(value), base).href;
  const description = meta.description ?? undefined;
  const canonical = meta.alternates?.canonical;
  const languages = Object.entries(meta.alternates?.languages ?? {}).flatMap(([lang, href]) =>
    listOf(href as Url | Url[]).map((value) => [lang, abs(value)] as const),
  );
  const og = (meta.openGraph ?? {}) as Record<string, unknown>;
  const ogTags: [string, string | undefined][] = [
    ["og:title", typeof og.title === "string" ? og.title : titleOf(meta)],
    ["og:description", typeof og.description === "string" ? og.description : description],
    ["og:url", og.url ? abs(og.url as Url) : undefined],
    ["og:site_name", og.siteName as string | undefined],
    ["og:locale", og.locale as string | undefined],
    ...listOf(og.images as Url | Url[] | undefined).map(
      (image) => ["og:image", abs(image)] as [string, string],
    ),
    ["og:type", (og.type as string | undefined) ?? "website"],
    // An article's dates, byline and topic (pageMetadata's article option), after og:type as Next prints them.
    ...(og.type === "article"
      ? ([
          ["article:published_time", og.publishedTime as string | undefined],
          ["article:modified_time", og.modifiedTime as string | undefined],
          ...listOf(og.authors as string | string[] | undefined).map(
            (author) => ["article:author", author] as [string, string],
          ),
          ["article:section", og.section as string | undefined],
        ] as [string, string | undefined][])
      : []),
  ];
  // Feeds the page points to (pageMetadata's feeds option), such as the blog's RSS.
  const feeds = Object.entries(meta.alternates?.types ?? {}).flatMap(([type, href]) =>
    listOf(href as Url | Url[] | null).map((value) => [type, abs(value)] as const),
  );
  const twitter = meta.twitter as { card?: string } | null | undefined;
  const robots = meta.robots;
  const rules = typeof robots === "object" && robots !== null ? robots : {};
  const noindex = rules.index === false;
  const detection = meta.formatDetection;
  const theme = themeColor(viewport);
  return (
    <Fragment>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      {theme ? <meta name="theme-color" content={theme} /> : null}
      <title>{titleOf(meta)}</title>
      {description ? <meta name="description" content={description} /> : null}
      {noindex ? (
        <meta
          name="robots"
          content={rules.follow === false ? "noindex, nofollow" : "noindex, follow"}
        />
      ) : null}
      {canonical ? <link rel="canonical" href={abs(canonical as Url)} /> : null}
      {languages.map(([lang, href]) => (
        <link rel="alternate" hreflang={lang} href={href} />
      ))}
      {feeds.map(([type, href]) => (
        <link rel="alternate" type={type} href={href} />
      ))}
      {detection ? (
        <meta
          name="format-detection"
          content={DETECTION_KEYS.filter((key) => detection[key] === false)
            .map((key) => `${key}=no`)
            .join(", ")}
        />
      ) : null}
      {ogTags.map(([property, content]) =>
        content ? <meta property={property} content={content} /> : null,
      )}
      {twitter?.card ? <meta name="twitter:card" content={twitter.card} /> : null}
      <link rel="icon" href="/icon.svg" />
      <link rel="apple-touch-icon" href="/apple-icon" />
      <link rel="preload" href={assets.font} as="font" crossorigin />
      <link rel="preload" href={assets.title} as="font" crossorigin />
      <link rel="stylesheet" href={assets.css} />
      <script type="module" src={assets.js}></script>
      {scripts.map((src) => (
        <script type="module" src={src}></script>
      ))}
      <script>{raw(PREFETCH_SCRIPT)}</script>
      {jsonLd.map((data) => (
        <script type="application/ld+json">
          {raw(JSON.stringify(data).replace(/</g, "\\u003c"))}
        </script>
      ))}
    </Fragment>
  );
}
