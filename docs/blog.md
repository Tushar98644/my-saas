# Blog

The blog lives at `/blog` (index) and `/blog/<slug>` (article), as lean static pages (`src/lean/pages/blog.tsx`,
written by `scripts/site-build/lean-build.ts`). It is in English and in each language with translated articles (Spanish today):
`/es/blog` lists the Spanish articles, and each article has hreflang alternates only to the versions that exist.
Translating: [docs/blog-translation.md](blog-translation.md).

## Where things are

| What                                                     | Where                                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Articles (one text file per language, newest first)      | `src/content/blog/en.json`                                                                 |
| Article list, related articles, plain text, reading time | `src/content/blog/index.ts`                                                                |
| Article shape                                            | `src/content/blog/types.ts`                                                                |
| Otto tools an article can link, with their plan          | `src/content/blog/tools.ts`                                                                |
| RSS feed                                                 | `src/content/blog/rss.ts`, served by `src/app/blog/rss.xml/route.ts` at `/blog/rss.xml`    |
| Pages                                                    | `src/lean/pages/blog.tsx` (lean HTML); `LatestArticles` in `src/content/blog/_components/` |
| Translations                                             | `src/content/blog/<locale>.json`, registry `translations.ts`                               |
| Page words (eyebrow, byline, "Copy template")            | `src/i18n/messages/en/blog.ts`                                                             |
| Tests                                                    | `src/content/blog/blog.test.ts`, `src/content/blog/blog-pages.test.tsx`                    |

No MDX: articles are plain data like the resume examples, so the tests can check every word (`blog.test.ts` holds each file to the shape in `types.ts`), and there's no new dependency. What an article says about Otto's plans is written as a fact, `{pro}`, `{proPrice}`, `{proFixes}`, `{proTailored}`, `{freeFixes}`, `{freeMatches}` or `{freeTracker}`, and filled from `src/config/plans.ts` (`read.ts`).

## Add an article

1. Copy the `tell-me-about-yourself` entry in `en.json`.
2. Fill in:
   - `slug`: lowercase words joined by `-`. Never change it once published.
   - `title`: under 60 characters. It's the H1 and the search title.
   - `crumb`: a short name for the breadcrumb (32 characters at most), so it fits a phone.
   - `description`: 140 to 155 characters.
   - `topic`: one or two words, such as `Interviews` or `Resumes`.
   - `published` and `updated`: `YYYY-MM-DD`. Bump `updated` when the article changes in substance.
   - `lead`: one or two sentences under the title.
   - `top`: the useful thing at the top: a `template` (parts with `[blanks]`; the page adds a copy button), a `checklist`, or a `tool`.
   - `sections`: each with a stable `id` (its anchor) and blocks: `p`, `ul`, `ol`, `table`, `example`, `note`, `tool`.
   - `faq`: three or more questions. They become FAQPage JSON-LD word for word.
   - `tools`: the Otto tools to show at the end (keys of `BLOG_TOOLS`).
   - `related`: other article slugs, most related first; the newest others fill the rest.
3. Run `bunx vitest run src/content/blog "src/content/blog"` and `bun run typecheck`.

Inline text supports only `**bold**` and `[label](/path)` links. Internal links must be pages the site serves; external links must be `https://`.

That's all: the sitemap, `llms.txt`, `llms-full.txt`, the RSS feed, the index page, the free tools page's "From the blog" list and the JSON-LD all read the article list.

## Writing rules (the tests check most of them)

- US English for readers anywhere. No India-only terms (lakh, CTC, fresher and so on).
- No statistics without a source shown on the page: no percentages, "studies show" or "1 in 5".
- No promises: nothing like "guaranteed", "beat the ATS" or "you will get the job".
- Name Pro features as Pro. A `tool` block about a Pro tool must say `{pro}` in its text; tool cards show Free or Pro from `src/config/plans.ts`.
- Made-up examples say they're made up.

## SEO

- Metadata: title, description, canonical, `og:type` `article` with published and modified times, and an RSS `<link rel="alternate">`.
- Share image: the site's `/opengraph-image`.
- JSON-LD: `Article`, `BreadcrumbList` and `FAQPage`, all from the same data the page shows.
- Sitemap: every article with its `updated` day; the index takes the newest one.

## Translating

See [docs/blog-translation.md](blog-translation.md): one entry per article in `<locale>.json`, and one
registry line. A language's blog publishes only once it has articles, even with the `blog`
namespace translated. The RSS feed and `llms-full.txt` stay English; `llms.txt` lists translations per language.
