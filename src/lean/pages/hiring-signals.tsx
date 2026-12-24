/** @jsxImportSource @/lean */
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
import { companyViewPath } from "@/content/paths";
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

function hiringSignalsRoute(locale: Locale): string {
  return locale === "en" ? PATH : `/[lang]${PATH}`;
}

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

// The picks are radio buttons and the sheet does the switching: no script.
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
    <section class="pc" aria-labelledby="hiring-example-title">
      <h2 id="hiring-example-title">{t.title}</h2>
      {examples ? (
        <div class="hx">
          <div role="radiogroup" aria-labelledby="hiring-example-title">
            <span>{t.query.slice(0, t.query.indexOf(":") + 1)}</span>
            {examples.map((example, index) => (
              <label>
                <input type="radio" name="q" checked={index === 0} />
                {example.query}
              </label>
            ))}
          </div>
          <div>
            {examples.map((example) => (
              <ExampleTable example={example} t={t} format={format} href={href} />
            ))}
          </div>
          <p class="nn">
            {fmt(t.intro, { rows: EXAMPLE_ROWS, brand: BRAND.name })}{" "}
            {fmt(t.note, { brand: BRAND.name })}
          </p>
        </div>
      ) : (
        <div>
          <p>{t.unavailable}</p>
        </div>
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
  const most = Math.max(...example.companies.map((company) => company.roles));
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
                  <td data-h={roles} style={`--n:${(company.roles / most).toFixed(3)}`}>
                    {format.number(company.roles)}
                  </td>
                  <td>{format.list(company.titles, { type: "unit", style: "short" })}</td>
                  <td>
                    <a href={href(companyViewPath(companySlug(company.company)))}>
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
      class="pc wl"
      aria-labelledby="hiring-waitlist-title"
      novalidate
      data-p={pagePath}
      data-e={t.invalidEmail}
      data-d={t.done}
      data-f={t.failed}
    >
      <h2 id="hiring-waitlist-title">{t.title}</h2>
      <div>
        <div>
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
        free={`${t.eyebrow}.`}
        facts={t.audience}
      />
      <div class="qc" data-paint={frame.paint}>
        <ExampleSheet examples={examples} t={t.example} format={format} href={href} />
        <section class="pc" aria-labelledby="hiring-how-title">
          <h2 id="hiring-how-title">{t.how.title}</h2>
          <div>
            <p>{t.how.intro}</p>
            <ul role="list" class="nl">
              {HOW_ITEMS.map((key) => (
                <li>
                  <h3>{t.how.items[key].title}</h3>
                  <p>{fmt(t.how.items[key].text, { days, titles: maxTitles })}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section class="pc" aria-labelledby="hiring-use-title">
          <h2 id="hiring-use-title">{t.use.title}</h2>
          <div>
            <p>
              {fmt(t.use.intro, {
                tool: COMPANIES_HIRING_TOOL,
                connector: OTTO_JOBS_SERVER.title,
                brand: BRAND.name,
              })}
            </p>
            <div class="us">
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
