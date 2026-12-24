/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import { fitTitle } from "@/content/pages";
import { companyPath, SEO_PATHS, visaSponsorPath } from "@/content/paths";
import type { ListedJob } from "@/features/jobs/lib/companies/public-pages";
import { jobListPath } from "@/features/jobs/lib/lists/lists";
import { fmt } from "@/i18n/fmt";
import { formatFor } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import { picture } from "@/lib/assets/pictures";
import { SEO_LIMITS } from "@/lib/seo/limits";
import type { LeanAssets } from "../assets";
import type { Html } from "../jsx-runtime";
import { Crumbs, crumbsJsonLd, guideContext, renderGuide, rich, textLink } from "./guide-parts";
import { Card, Numbers } from "./list-parts";
import { Columns, Head, JobCard, Mark, Pills, ResumeCard } from "./startup-parts";

const LOCALE = "en" as const;
const HUB_DATA = "https://www.uscis.gov/archive/h-1b-employer-data-hub-files";
const UK_REGISTER =
  "https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers";
const OGL = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/";

export type SponsorCountry = { open: number; offers: number; refuses: number; could: number };
export type Sponsor = {
  slug: string;
  name: string;
  us?: SponsorCountry & { year: number; petitions: number; names: readonly string[] };
  uk?: SponsorCountry & { names: readonly string[] };
  jobs: readonly ListedJob[];
};
type Words = Messages["visaSponsors"];

const COUNTRIES = ["us", "uk"] as const;
const VISA_LISTS = {
  us: "visa-sponsorship/united-states",
  uk: "visa-sponsorship/united-kingdom",
} as const;

// A logo on each of 700 rows would double the page.
const WITH_LOGO = 16;

const format = formatFor(LOCALE);
const count = (n: number) => format.number(n);
const day = (ms: number) =>
  format.date(ms, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export const couldBeSponsored = ({ us, uk }: Pick<Sponsor, "us" | "uk">) =>
  (us?.could ?? 0) + (uk?.could ?? 0);

export async function sponsorSaid({ name: company, us }: Sponsor): Promise<string> {
  const { said } = await loadMessages(LOCALE, "visaSponsors");
  return us
    ? format.plural(said.us, us.petitions, { company, year: us.year })
    : fmt(said.uk, { company });
}

function answerOf(words: Words, { name: company, us, uk }: Sponsor, readAt: number): string {
  const values = {
    company,
    name: uk?.names.length === 1 ? uk.names[0]! : company,
    date: day(readAt),
    count: count(us?.petitions ?? 0),
    year: us?.year ?? 0,
  };
  return fmt(words.answer[us && uk ? "both" : us ? "us" : "uk"], values);
}

function whatPostsSay(
  words: Words,
  company: string,
  place: string,
  at: SponsorCountry,
  now: number,
): string {
  const { says } = words;
  const silent = at.open - at.offers - at.refuses;
  return [
    format.plural(says.open, at.open, { date: day(now), company, place }),
    at.offers > 0 ? format.plural(says.offers, at.offers) : says.noOffers,
    at.refuses > 0 ? format.plural(says.refuses, at.refuses) : "",
    silent > 0 ? fmt(says.silent, { count: count(silent) }) : "",
    at.could > 0 ? format.plural(says.could, at.could) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function Record({
  words: { record },
  sponsor: { us, uk },
}: {
  words: Words;
  sponsor: Sponsor;
}): Html {
  return (
    <div class="vr">
      {us ? (
        <div>
          <p>{record.us}</p>
          <Numbers
            label={record.us}
            stats={[
              { label: format.plural(record.petitions, us.petitions), value: count(us.petitions) },
              { label: record.year, value: String(us.year) },
            ]}
          />
        </div>
      ) : null}
      {uk ? (
        <div>
          <p>{record.uk}</p>
          <Numbers label={record.uk} stats={[{ label: record.register, value: record.licensed }]} />
        </div>
      ) : null}
    </div>
  );
}

function PostsBar({
  words: { posts },
  place,
  at,
}: {
  words: Words;
  place: string;
  at: SponsorCountry;
}): Html {
  const { open, offers, refuses } = at;
  const part = (n: number) => `${((n / open) * 100).toFixed(1)}%`;
  return (
    <div class="vb">
      <p>
        {fmt(posts.open, { place })} <b>{count(open)}</b>
      </p>
      <i aria-hidden="true" style={`--a:${part(offers)};--b:${part(offers + refuses)}`}></i>
      <dl>
        {[
          { label: posts.offers, n: offers },
          { label: posts.refuses, n: refuses },
          { label: posts.silent, n: open - offers - refuses },
        ].map(({ label, n }) => (
          <div>
            <dt>{label}</dt>
            <dd>{count(n)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const linksTo = (...hrefs: readonly string[]) => ({
  link: (chunk: string, index: number) => textLink(hrefs[index]!)(chunk),
});

export async function renderSponsor(
  sponsor: Sponsor,
  assets: LeanAssets,
  {
    readAt,
    now,
    pages,
    lists,
  }: {
    readAt: number;
    now: number;
    pages: ReadonlySet<string>;
    lists: ReadonlySet<string>;
  },
): Promise<string> {
  const [ctx, words, t] = await Promise.all([
    guideContext(LOCALE),
    loadMessages(LOCALE, "visaSponsors"),
    loadMessages(LOCALE, "jobPages"),
  ]);
  const { slug, name: company, us, uk, jobs } = sponsor;
  const path = visaSponsorPath(slug);
  const title = fmt(words.title, { company });
  const full = fmt(words.meta[us && uk ? "both" : us ? "us" : "uk"], { company });
  const crumbs = [
    { name: ctx.product.common.home, path: ROUTES.home },
    { name: words.crumb, path: SEO_PATHS.visaSponsors },
    { name: company, path },
  ];
  const search = { company: slug, visa: "1" };
  const board = (params: Record<string, string> = search) =>
    `${ROUTES.home}?${new URLSearchParams({ ...search, ...params })}`;
  const at = COUNTRIES.flatMap((country) => {
    const found = sponsor[country];
    return found && found.open > 0 ? [{ country, place: words.places[country], ...found }] : [];
  });
  const visaLists = at.filter(({ country }) => lists.has(VISA_LISTS[country]));
  const could = couldBeSponsored(sponsor);
  const { posts, source, more } = words;
  return renderGuide({
    ctx,
    meta: {
      ...fitTitle(full.length <= SEO_LIMITS.title ? full : title),
      description: fmt(words.meta.description, { said: await sponsorSaid(sponsor) }),
      path,
    },
    route: `${SEO_PATHS.visaSponsors}/[slug]`,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, LOCALE)],
    main: (
      <div class="co sj">
        <Crumbs label={ctx.product.common.breadcrumb} crumbs={crumbs} />
        <header class="sh vh">
          <div>
            <h1>{title}</h1>
            <p>{answerOf(words, sponsor, readAt)}</p>
            <p>{words.promise}</p>
            <div>
              {could > 0 ? (
                <a class="b p" href={board()} rel="nofollow">
                  {format.plural(words.see, could)}
                </a>
              ) : (
                visaLists.map(({ country, place }) => (
                  <a class="b p" href={jobListPath({ path: VISA_LISTS[country] })}>
                    {fmt(words.seeLists, { place })}
                  </a>
                ))
              )}
            </div>
          </div>
          <Record words={words} sponsor={sponsor} />
        </header>
        <Columns
          rows={jobs.length}
          list={
            jobs.length > 0 ? (
              <JobCard
                title={words.jobs.title}
                jobs={jobs}
                more={{ params: search, label: words.jobs.all }}
                t={t}
                format={format}
                href={ctx.href}
                boardHref={board}
              />
            ) : (
              <section aria-labelledby="newest-title" class="sa">
                <h2 id="newest-title">{words.jobs.title}</h2>
                <p>
                  {fmt(words.jobs.none, {
                    places: at.map(({ place }) => place).join(` ${words.and} `),
                  })}
                </p>
              </section>
            )
          }
          blocks={[
            {
              tall: [60 + at.length * 170, 60 + at.length * 170],
              html: (
                <Card id="says-title" title={posts.short} paint="iris">
                  {at.map(({ place, ...found }) => (
                    <PostsBar words={words} place={place} at={found} />
                  ))}
                </Card>
              ),
            },
            {
              tall: [60 + at.length * 90, 60 + at.length * 210],
              html: (
                <section aria-labelledby="posts-title" class="sa">
                  <h2 id="posts-title">{posts.title}</h2>
                  {at.map(({ place, ...found }) => (
                    <p>{whatPostsSay(words, company, place, found, now)}</p>
                  ))}
                </section>
              ),
            },
            {
              tall: [110 + (visaLists.length + 1) * 38, 110 + (visaLists.length + 1) * 50],
              html: (
                <Card id="more-title" title={more.title} paint="iris">
                  <ul role="list">
                    {pages.has(slug) ? (
                      <li>
                        <p>{rich(more.company, linksTo(companyPath(slug)), { company })}</p>
                      </li>
                    ) : null}
                    {visaLists.map(({ country, place }) => (
                      <li>
                        <p>
                          {rich(more.lists, linksTo(jobListPath({ path: VISA_LISTS[country] })), {
                            place,
                          })}
                        </p>
                      </li>
                    ))}
                    <li>
                      <p>{rich(more.hub, linksTo(SEO_PATHS.visaSponsors))}</p>
                    </li>
                  </ul>
                </Card>
              ),
            },
            {
              tall: [us && uk ? 230 : 170, us && uk ? 560 : 330],
              html: (
                <section aria-labelledby="source-title" class="sa">
                  <h2 id="source-title">{source.title}</h2>
                  {us ? (
                    <p>
                      {rich(source.us, linksTo(HUB_DATA), {
                        names: us.names.join(` ${words.or} `),
                        year: us.year,
                        before: us.year - 1,
                      })}
                    </p>
                  ) : null}
                  {uk ? (
                    <p>
                      {rich(source.uk, linksTo(UK_REGISTER, OGL), {
                        names: uk.names.join(` ${words.or} `),
                      })}
                    </p>
                  ) : null}
                  <p>{source.jobs}</p>
                </section>
              ),
            },
          ]}
        />
        <ResumeCard
          title={ctx.seo.checkCta.title}
          text={ctx.seo.checkCta.text}
          match={{
            href: ctx.href(SEO_PATHS.jobMatch),
            label: ctx.product.common.checkButtons.match,
          }}
          check={{ href: ctx.href(ROUTES.studio), label: ctx.product.common.checkButtons.check }}
        />
      </div>
    ),
  });
}

export async function renderSponsorHub(
  sponsors: readonly Sponsor[],
  assets: LeanAssets,
  { readAt, lists }: { readAt: number; lists: ReadonlySet<string> },
): Promise<string> {
  const [ctx, words] = await Promise.all([
    guideContext(LOCALE),
    loadMessages(LOCALE, "visaSponsors"),
  ]);
  const { hub } = words;
  const crumbs = [
    { name: ctx.product.common.home, path: ROUTES.home },
    { name: words.crumb, path: SEO_PATHS.visaSponsors },
  ];
  const hiringIn = (country: (typeof COUNTRIES)[number]) =>
    sponsors
      .flatMap(({ slug, name, [country]: at }) =>
        at && at.open > 0 ? [{ slug, name, ...at }] : [],
      )
      .sort((a, b) => b.could - a.could || b.open - a.open || (a.slug < b.slug ? -1 : 1));
  const parts = COUNTRIES.map((country) => ({ country, of: hiringIn(country) }));
  const totals = Object.fromEntries(parts.map(({ country, of }) => [country, count(of.length)]));
  const date = day(readAt);
  return renderGuide({
    ctx,
    meta: {
      ...fitTitle(hub.metaTitle),
      description: fmt(hub.description, totals),
      path: SEO_PATHS.visaSponsors,
    },
    route: SEO_PATHS.visaSponsors,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, LOCALE)],
    main: (
      <div class="co sj">
        <Crumbs label={ctx.product.common.breadcrumb} crumbs={crumbs} />
        <Head title={hub.title} image={picture("/board/map.avif")}>
          <p>{fmt(hub.intro, totals)}</p>
          <p>{words.promise}</p>
          <Pills
            label={hub.title}
            pills={parts
              .filter(({ of }) => of.length > 0)
              .map(({ country, of }) => ({
                label: hub[country],
                href: `#${country}-title`,
                count: count(of.length),
                on: false,
              }))}
          />
        </Head>
        <div class="sv">
          {parts.map(({ country, of }) =>
            of.length > 0 ? (
              <section aria-labelledby={`${country}-title`} class="sg w vl" data-paint="iris">
                <h2 id={`${country}-title`}>{hub[country]}</h2>
                <p class="jp">
                  <span>{hub.number}</span>
                  {lists.has(VISA_LISTS[country]) ? (
                    <a class="b p" href={jobListPath({ path: VISA_LISTS[country] })}>
                      {fmt(words.seeLists, { place: words.places[country] })}
                    </a>
                  ) : null}
                </p>
                <ul role="list">
                  {of.map(({ slug, name, could }, i) => (
                    <li>
                      <a href={visaSponsorPath(slug)}>
                        {i < WITH_LOGO ? <Mark company={name} slug={slug} /> : null}
                        <span>{name}</span>
                        <small>{count(could)}</small>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
          <section aria-labelledby="source-title" class="sa sg w">
            <h2 id="source-title">{words.source.title}</h2>
            <p>{hub.missing}</p>
            <p>{rich(hub.sourceUs, linksTo(HUB_DATA), { date })}</p>
            <p>{rich(hub.sourceUk, linksTo(UK_REGISTER, OGL), { date })}</p>
          </section>
        </div>
      </div>
    ),
  });
}
