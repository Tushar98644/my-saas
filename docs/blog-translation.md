# Translating the blog

The blog publishes in a language article by article. A language serves `/<lang>/blog` and `/<lang>/blog/<slug>` only
for the articles translated into it; every other article stays English-only, with no hreflang to a page that doesn't
exist. Spanish (`es`) has all 20 articles; pt-BR, fr and de have the blog's page words but no articles yet, so they
publish nothing.

## Files

| What                                             | Where                                                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| English article (the source)                     | `src/lib/seo-pages/blog/articles/<file>.ts`                             |
| Translated article, one file each                | `src/lib/seo-pages/blog/articles/<locale>/<slug>.ts` (`es`, `pt-BR`, …) |
| The language's article list                      | `src/lib/seo-pages/blog/articles/<locale>/index.ts`                     |
| Registry: one line per language                  | `BLOG_TRANSLATIONS` in `src/lib/seo-pages/blog/translations.ts`         |
| Page words (byline, "Copy template", tool cards) | `src/i18n/messages/<locale>/blog.ts` (all four languages have it)       |

The file is named by the article's **slug**, not the English file name (`application-status-meanings.ts` holds the slug
`greenhouse-icims-taleo-application-status`, so its Spanish file is `es/greenhouse-icims-taleo-application-status.ts`).

A translated file is the same `BlogArticle` as the English one, as its default export:

```ts
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const article: BlogArticle = {
  slug: "tell-me-about-yourself", // the English slug, unchanged
  // ...every other field in the language
};

export default article;
```

The language's `index.ts` lists its files:

```ts
import type { BlogArticle } from "../../types";
import tellMeAboutYourself from "./tell-me-about-yourself";

export default [tellMeAboutYourself] satisfies readonly BlogArticle[];
```

and the registry gets one line, the first time a language has an article:

```ts
export const BLOG_TRANSLATIONS = {
  es: () => import("./articles/es"),
  fr: () => import("./articles/fr"), // ← the new line
} as const satisfies Partial<Record<Translated, Load>>;
```

That's all. The index, related articles, sitemap (with hreflang between existing versions), `llms.txt`, the free tools
page's "From the blog" list and the lean build (`scripts/lean-build.ts`) all read the registry. Several translators can
work at once: each touches only its own folder and its one registry line.

## What stays, what changes

Keep exactly as in English:

- `slug`, every section `id` (anchors), the section order, the number of FAQ questions, the `top` block's kind, `tools`
  and `related`. The tests compare them with the English article.
- `author: BLOG_AUTHOR`.
- External links (English sources are fine) and the constants that hold them; copy the constants into your file.
- Plan names and limits from `@/config/plans` (`PLANS.pro.name`, `TRACKER_LIMITS`…): interpolate them, never type them.

Change:

- `published` and `updated`: the day the translation goes live (not the English dates). Bump `updated` when it changes.
- `title` (under 60 characters, the H1 and search title), `crumb` (32 at most), `description` (140 to 155),
  `topic`, `lead`, every heading, block, template part, example and FAQ.
- Internal links: write the same unprefixed paths as English (`${SEO_PATHS.resumeChecker}`, `${blogPath("…")}`,
  `${atsPath("workday")}`); the page turns them into the language's own address. **Each one must be published in your
  language** (the test checks it). Today that rules out `SEO_PATHS.hiringReport` (`/startup-hiring-report`, English
  only) in every language, and any blog article your language hasn't translated yet. Drop the link or point to a
  published page instead.
- Template `[blanks]` stay in square brackets, translated: `[tu puesto o área]`.

## Style

- Write as a native writer for job seekers, not a word-for-word translation. Short sentences, the reader addressed
  directly. Re-order or re-phrase freely; keep the facts.
- Use the words people search in that language for the title and description: check a few with a web search before
  settling on a title.
- Same rules as English (the tests check most): no promises ("garantizado", "superar el ATS", "100 % ATS"), no
  statistics without a source on the page (no percentages, "estudios demuestran", "1 de cada 5"), made-up examples say
  they're made up, a `tool` block about a Pro tool says `PLANS.pro.name`.
- Localize where the advice really differs, in a sentence or two, without new statistics: CV photo and personal data,
  length (one page vs two), notice periods, how people apply (portals, LinkedIn, email). Keep US-specific facts (a state
  law, a US agency) but say they are US examples.

### Spanish (es)

- Neutral Spanish for Spain and Latin America, `tú`. Avoid words only one side uses (`ordenador`/`computadora`: say
  `equipo` or rephrase; `aplicar a` is a calque: say `postularte`, `enviar tu candidatura` or `solicitar`).
- Terms: **currículum** (with the accent) and **CV** both, as people search both; **ATS** (explain once as "software de
  selección" or "sistema de seguimiento de candidatos"); **oferta de empleo** / **vacante**; **candidatura** /
  **solicitud**; **carta de presentación**; **entrevista de trabajo**; **reclutador** / **selección de personal**;
  **"Háblame de ti"** for "Tell me about yourself"; **correo de seguimiento**; **ofertas fantasma** for ghost jobs;
  **preguntas eliminatorias** for knockout questions; **startup** stays.
- Spain and much of Latin America still put a photo and personal details on a CV; say when that's worth leaving out
  (ATS applications, companies abroad) instead of telling readers never to do it.
- Quotes in examples use `“…”`; keep `**bold**` and `[label](/path)` as the only markup.

## Checklist

1. The file is `articles/<locale>/<slug>.ts`, default export, slug unchanged; listed in `articles/<locale>/index.ts`.
2. Title < 60, crumb ≤ 32, description 140-155 characters, all in the language.
3. Section ids, section order, FAQ count, top kind, tools and related match English.
4. Every internal link is published in the language; external links are `https://`.
5. No promises, no unsourced statistics, plan names interpolated.
6. `published`/`updated` are the translation's own day.

## Tests

```sh
bunx vitest run src/lib/seo-pages/blog src/lean/pages/blog.test.ts src/lean/guides-build.test.ts \
  src/i18n/messages.test.ts "src/app/[lang]/(marketing)/blog" src/app/seo.test.ts --maxWorkers=2
bunx eslint src/lib/seo-pages/blog
bun run typecheck
```

The first article in a new language also needs, in the same change:

- its promise and statistics patterns in `TRANSLATED_RULES` in `src/lib/seo-pages/blog/blog.test.ts` (the test fails
  until they're there);
- the expected counts in `blog-pages.test.tsx` (`publishedLocales("/blog")`);
- `/<lang>/blog` in the links of that language's pages in `src/lean/fixtures/live-*.json`, since its header and footer
  now link the blog (the `src/lean/pages/*.test.ts` "links added" checks say which).

`blog.test.ts` holds every translated article to the English bar and checks its structure and links;
`guides-build.test.ts` checks the built pages match the sitemap, in every language. Run `scripts/lean-build.ts` only for
a local look (`bun scripts/lean-build.ts`, then the page under `public/_l/p/<locale>/blog/`).

## Choices

- **RSS stays English-only** (`/blog/rss.xml`). Translated pages don't link a feed: an English feed on a Spanish page
  would be the wrong language, and a feed per language can come when there is demand.
- **`llms.txt`** lists the translated articles under one section per language; **`llms-full.txt`** stays English, so
  the full-text file doesn't double in size with the same advice.
