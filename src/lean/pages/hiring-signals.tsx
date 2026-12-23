/** @jsxImportSource @/lean */
// Hiring signals (/hiring-signals) as plain HTML: the words, live example tables and links of the App Router page
// it replaced, printed from the day's examples by the ISR route handler in
// src/app/[lang]/(marketing)/hiring-signals/route.ts (docs/page-weight/architecture.md, "D" pages). The waitlist
// form is the page's own script (src/lean/client/waitlist.ts). The output depends only on the examples and the
// language, so unchanged examples print the same bytes.
import { toolFrame } from "@/components/site/tool-frame";
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/content/kept";
import { companyPath } from "@/content/paths";
import { HIRING_SIGNALS_LIMITS } from "@/features/jobs/lib/companies/hiring-signals";
import { companySlug } from "@/features/jobs/lib/companies/public-pages";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import {
  claudeCodeCommand,
  COMPANIES_HIRING_TOOL,
  OTTO_JOBS_PATH,
  OTTO_JOBS_SERVER,
} from "@/lib/mcp/server-info";
import { absoluteUrl } from "@/lib/seo/urls";
import { EXAMPLE_ROWS, type HiringExample } from "@/app/[lang]/(marketing)/hiring-signals/examples";
import {
  WAITLIST_FEATURES,
  WAITLIST_LIMITS,
} from "@/app/[lang]/(marketing)/hiring-signals/waitlist";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { MoreTools, ToolHead } from "../tool-parts";
import type { LeanPageResult } from "./company";
import { renderNotFound } from "./not-found";

export const HIRING_SIGNALS_PATH = "/hiring-signals";
const PATH = HIRING_SIGNALS_PATH;
const { days, titles: maxTitles, companies: maxCompanies } = HIRING_SIGNALS_LIMITS;
const HOW_ITEMS = ["count", "titles", "link"] as const;

type Words = Messages["hiringSignals"];

// The App Router route this page replaced, as routeTemplate() names it for analytics.
function hiringSignalsRoute(locale: Locale): string {
  return locale === "en" ? PATH : `/[lang]${PATH}`;
}

// A message's <link>…</link> as a link to href (src/i18n/rich.tsx's rule: tags are read before values go in).
function linked(template: string, href: string): Html {
  const parts: (Html | string)[] = [];
  let last = 0;
  for (const match of template.matchAll(/<link>([\s\S]*?)<\/link>/g)) {
    parts.push(template.slice(last, match.index));
    parts.push(<a href={href}>{match[1] ?? ""}</a>);
    last = match.index + match[0].length;
  }
  parts.push(template.slice(last));
  return <Fragment>{parts}</Fragment>;
}

// The live example as the tool itself: pick one of the day's searches, and see who posted the most openings. The picks
// are radio buttons and the sheet does the switching, so the page needs no script for it.
function ExampleSheet({
  examples,
  t,
  format,
  href,
}: {
  examples: readonly HiringExample[] | null;
  t: Words["example"];
  format: Format;
  href: (path: string) => string;
}): Html {
  return (
    <section class="hx" aria-labelledby="hiring-example-title">
      <div>
        <h2 id="hiring-example-title">{t.title}</h2>
        {examples ? (
          <div role="radiogroup" aria-labelledby="hiring-example-title">
            <span>{t.query.slice(0, t.query.indexOf(":") + 1)}</span>
            {examples.map((example, index) => (
              <label>
                <input type="radio" name="q" checked={index === 0} />
                {example.query}
              </label>
            ))}
          </div>
        ) : null}
      </div>
      {examples ? (
        <Fragment>
          <div>
            {examples.map((example) => (
              <ExampleTable example={example} t={t} format={format} href={href} />
            ))}
          </div>
          <p class="nn">
            {fmt(t.intro, { rows: EXAMPLE_ROWS, brand: BRAND.name })}{" "}
            {fmt(t.note, { brand: BRAND.name })}
          </p>
        </Fragment>
      ) : (
        <p>{t.unavailable}</p>
      )}
    </section>
  );
}

function ExampleTable({
  example,
  t,
  format,
  href,
}: {
  example: HiringExample;
  t: Words["example"];
  format: Format;
  href: (path: string) => string;
}): Html {
  const more = example.totalCompanies - example.companies.length;
  const roles = fmt(t.roles, { days });
  return (
    <div>
      {example.companies.length === 0 ? (
        <p>{fmt(t.none, { days })}</p>
      ) : (
        <Fragment>
          <table aria-label={fmt(t.query, { query: example.query })}>
            <thead>
              <tr>
                <th scope="col">{t.company}</th>
                <th scope="col">{roles}</th>
                <th scope="col">{t.titles}</th>
                <th scope="col">{t.careers}</th>
              </tr>
            </thead>
            <tbody>
              {example.companies.map((company) => (
                <tr>
                  <th scope="row">{company.company}</th>
                  <td data-h={roles}>{format.number(company.roles)}</td>
                  <td>{format.list(company.titles, { type: "unit", style: "short" })}</td>
                  <td>
                    <a href={href(companyPath(companySlug(company.company)))}>
                      <span class="sr">{fmt(t.careersLink, { company: company.company })} </span>
                      {fmt(t.via, { source: SOURCE_INFO[company.source].name })}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {more > 0 ? <p>{format.plural(t.more, more)}</p> : null}
        </Fragment>
      )}
    </div>
  );
}

// The waitlist, one sheet: which parts on the left, where to write on the right. The script does the rest
// (src/lean/client/waitlist.ts). Its messages ride on the form: the bad email line, the thank-you and the failure line.
function WaitlistForm({
  t,
  pagePath,
  href,
}: {
  t: Words["waitlist"];
  pagePath: string;
  href: string;
}) {
  return (
    <form
      class="k wl"
      aria-labelledby="hiring-waitlist-title"
      novalidate
      data-p={pagePath}
      data-e={t.invalidEmail}
      data-d={t.done}
      data-f={t.failed}
    >
      <div>
        <h2 id="hiring-waitlist-title">{t.title}</h2>
        <p>{t.intro}</p>
        <fieldset>
          <legend>{t.pick}</legend>
          {WAITLIST_FEATURES.map((feature) => (
            <label>
              <input type="checkbox" name="features" value={feature} />
              {t.features[feature]}
            </label>
          ))}
        </fieldset>
      </div>
      <div>
        <div>
          <label for="we">{t.email}</label>
          <input
            type="email"
            name="email"
            autocomplete="email"
            required
            maxlength={WAITLIST_LIMITS.emailChars}
            id="we"
            aria-describedby="we-h"
          />
          <p id="we-h">{t.emailHint}</p>
        </div>
        <div>
          <label for="wn">{t.note}</label>
          <input
            name="note"
            maxlength={WAITLIST_LIMITS.noteChars}
            id="wn"
            aria-describedby="wn-h"
          />
          <p id="wn-h">{t.noteHint}</p>
        </div>
        <button type="submit" class="b p l">
          {t.submit}
        </button>
        <p role="status" aria-live="polite"></p>
        <p class="nn">{linked(t.privacy, href)}</p>
      </div>
    </form>
  );
}

async function renderHiringSignals(
  locale: Locale,
  examples: readonly HiringExample[] | null,
  assets: LeanAssets,
): Promise<string> {
  const [t, words, locales, published, frame] = await Promise.all([
    loadMessages(locale, "hiringSignals"),
    shellWords(locale),
    publishedLocales(PATH),
    publishedPages(locale),
    toolFrame(locale, "hiringSignals"),
  ]);
  const href = keptLinks(locale, published);
  const format = formatFor(locale);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: t.meta.title,
      description: fmt(t.meta.description, { days, connector: OTTO_JOBS_SERVER.title }),
      path: PATH,
      locale,
      locales,
    }),
  );
  const mcpUrl = absoluteUrl(OTTO_JOBS_PATH);

  const main = (
    <Fragment>
      <ToolHead
        back={frame.back}
        art={frame.art}
        title={
          <Fragment>
            {t.title} <em class="display-em">{t.titleEm}</em>
          </Fragment>
        }
        lead={fmt(t.intro, { days })}
        free={t.eyebrow}
        facts={t.audience}
      />
      <div class="qc">
        <ExampleSheet examples={examples} t={t.example} format={format} href={href} />
        <section aria-labelledby="hiring-how-title">
          <h2 id="hiring-how-title">{t.how.title}</h2>
          <p>{t.how.intro}</p>
          <ul role="list" class="nl t">
            {HOW_ITEMS.map((key) => (
              <li>
                <h3>{t.how.items[key].title}</h3>
                <p>{fmt(t.how.items[key].text, { days, titles: maxTitles })}</p>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="hiring-use-title">
          <h2 id="hiring-use-title">{t.use.title}</h2>
          <p>
            {fmt(t.use.intro, {
              tool: COMPANIES_HIRING_TOOL,
              connector: OTTO_JOBS_SERVER.title,
              brand: BRAND.name,
            })}
          </p>
          <div class="hv us">
            <div>
              <h3>{t.use.url}</h3>
              <code>{mcpUrl}</code>
              <p>{t.use.claude}</p>
              <p>{t.use.chatgpt}</p>
            </div>
            <div>
              <h3>{t.use.code}</h3>
              <code>{claudeCodeCommand(mcpUrl)}</code>
              <h3>{t.use.ask}</h3>
              <blockquote>{fmt(t.use.prompt, { tool: COMPANIES_HIRING_TOOL })}</blockquote>
              <p>{fmt(t.use.limit, { companies: maxCompanies })}</p>
            </div>
          </div>
        </section>
        <WaitlistForm
          t={t.waitlist}
          pagePath={localizedPath(locale, PATH)}
          href={href(ROUTES.privacy)}
        />
        <MoreTools frame={frame} />
      </div>
    </Fragment>
  );

  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      scripts: [assets.scripts.waitlist],
    }),
    route: hiringSignalsRoute(locale),
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, PATH) })),
    children: main,
  });
}

export type ExamplesReader = () => Promise<readonly HiringExample[] | null>;

// What the route handler answers for /<lang>/hiring-signals: a 404 in a language that doesn't publish it (route
// handlers get no layouts), before the read. The examples read never throws: when the database can't answer,
// the page says the live example isn't available, as the App Router page did.
export async function hiringSignalsFor(
  segment: string,
  read: ExamplesReader,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : "en";
  if (!isEnabledLocale(found) || !(await isPublished(found, PATH)))
    return {
      status: 404,
      html: await renderNotFound(locale, hiringSignalsRoute(locale), assets),
      noindex: true,
    };
  return {
    status: 200,
    html: await renderHiringSignals(found, await read(), assets),
    noindex: false,
  };
}
