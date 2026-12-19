import { Fragment, type ReactNode } from "react";
import { LEGAL_LAST_UPDATED } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { DEFAULT_LOCALE } from "@/i18n/config";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { rich, type RichTags } from "@/i18n/rich";
import type { MessageValue } from "@/i18n/types";
import { cn } from "@/lib/utils";
import { H1_CLASSES } from "../ats/_components/guide-parts";
import { LegalContents, type ContentsEntry } from "./legal-contents";

// Links inside the hero's lead, drawn like the kit's (kit.module.css .link).
const LEAD_LINKS =
  "[&_a]:rounded-sm [&_a]:font-medium [&_a]:text-(--ink) [&_a]:underline [&_a]:decoration-(--line-2) [&_a]:underline-offset-4 [&_a:hover]:decoration-(--ink)";

export type LegalMessages = Messages["legal"];

// anchor: the English title, so every language shares the same heading ids.
export type LegalSection = { title: string; anchor?: string; body: ReactNode };

export type LegalPageProps = {
  t: LegalMessages["page"];
  format: Format;
  // The page's English address, linked from the note on a translation.
  path: string;
  title: string;
  intro?: ReactNode;
  summary?: readonly ReactNode[];
  action?: ReactNode;
  sections: readonly LegalSection[];
  updated?: string;
};

export const SHORT_VERSION_ID = "short-version";

// "main" is the skip link's target, so no section may take it.
const RESERVED_IDS = ["main", SHORT_VERSION_ID];

// A plain calendar date: format it in UTC, or zones west of UTC show the day before.
const DATE_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: "long", timeZone: "UTC" };

export function headingId(title: string): string {
  return title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function withHeadingIds<T extends { title: string; anchor?: string }>(
  items: readonly T[],
): Array<T & { id: string }> {
  const seen = new Map<string, number>(RESERVED_IDS.map((id) => [id, 1]));
  return items.map((item) => {
    const base = headingId(item.anchor ?? item.title) || "section";
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { ...item, id: count === 1 ? base : `${base}-${count}` };
  });
}

// One message per bullet or paragraph, in the English file's order so a translation can't reorder the list.
export function richList<T extends Readonly<Record<string, string>>>(
  english: T,
  messages: T,
  values?: Record<string, MessageValue>,
  tags?: Partial<Record<keyof T, RichTags>>,
): [string, ReactNode][] {
  return (Object.keys(english) as (keyof T & string)[]).map((key) => [
    key,
    rich(messages[key] as string, tags?.[key], values),
  ]);
}

export function Bullets({ items }: { items: readonly [string, ReactNode][] }) {
  return (
    <ul>
      {items.map(([key, item]) => (
        <li key={key}>{item}</li>
      ))}
    </ul>
  );
}

export function Paragraphs({ items }: { items: readonly [string, ReactNode][] }) {
  return items.map(([key, item]) => <p key={key}>{item}</p>);
}

function ShortVersion({
  title,
  items,
  action,
}: {
  title: string;
  items: readonly ReactNode[];
  action?: ReactNode;
}) {
  return (
    <section aria-labelledby={SHORT_VERSION_ID} className={cn(k.card, "mb-12")}>
      <div className={cn(k.cb, "px-5 sm:px-7 sm:pt-7 sm:pb-6")}>
        <h2 id={SHORT_VERSION_ID} className={k.ct}>
          {title}
        </h2>
        <ul className={cn(k.rows, "mt-5")}>
          {items.map((item, index) => (
            <li
              key={index}
              className="relative py-3.5 pl-5 text-[15px]/6 text-pretty text-(--ink-2) before:absolute before:top-[23px] before:left-0.5 before:size-1.5 before:rounded-full before:bg-(--accent)"
            >
              {item}
            </li>
          ))}
        </ul>
        {action ? <div className="mt-6 flex flex-wrap gap-3">{action}</div> : null}
      </div>
    </section>
  );
}

export function LegalPage({
  t,
  format,
  path,
  title,
  intro,
  summary,
  action,
  sections,
  updated = LEGAL_LAST_UPDATED,
}: LegalPageProps) {
  const headed = withHeadingIds(sections);
  const contents: ContentsEntry[] = [
    ...(summary ? [{ id: SHORT_VERSION_ID, title: t.shortVersion }] : []),
    ...headed.map(({ id, title }) => ({ id, title })),
  ];
  return (
    <>
      <header className={cn(k.wrap, k.hero)}>
        <div className={k.heroText}>
          <h1 className={cn(H1_CLASSES, "max-w-[20ch]")}>{title}</h1>
          {intro ? <div className={cn(k.lead, LEAD_LINKS)}>{intro}</div> : null}
          <p className={k.note}>
            {t.lastUpdated}{" "}
            <time dateTime={updated}>
              {format.date(new Date(`${updated}T00:00:00Z`), DATE_OPTIONS)}
            </time>
          </p>
          {format.locale === DEFAULT_LOCALE ? null : (
            <p className="max-w-[60ch] text-sm/6 text-(--ink-2)">
              {rich(t.englishGoverns, {
                link: (chunk) => (
                  <TextLink href={path} hrefLang="en">
                    {chunk}
                  </TextLink>
                ),
              })}
            </p>
          )}
        </div>
      </header>
      <div className="mx-auto mb-24 w-[calc(var(--fw)-2*var(--px))] overflow-clip rounded-[20px] bg-(--surface) shadow-(--ring) lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="hidden border-r border-(--line) lg:block">
          <nav
            aria-label={t.contents}
            className="sticky top-19 max-h-[calc(100dvh-4.75rem)] overflow-y-auto py-10 pr-5 pl-7"
          >
            <p className={cn(k.km, "pb-4")}>{t.contents}</p>
            <LegalContents entries={contents} />
          </nav>
        </div>
        <article className="min-w-0 px-5 pt-6 pb-12 sm:px-10 sm:pb-16 lg:px-14 lg:pt-10">
          <div className="max-w-[68ch]">
            <details className="group mb-10 border-y border-(--line) lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm/6 font-medium text-(--ink) [&::-webkit-details-marker]:hidden">
                {t.contents}
                <Icon
                  name="chevDown"
                  className="text-(--ink-3) transition-transform group-open:rotate-180"
                />
              </summary>
              <nav aria-label={t.contents} className="pb-4">
                <LegalContents entries={contents} />
              </nav>
            </details>
            {summary ? (
              <ShortVersion title={t.shortVersion} items={summary} action={action} />
            ) : null}
            <div className="prose-otto">
              {headed.map((section) => (
                <Fragment key={section.id}>
                  <h2 id={section.id}>{section.title}</h2>
                  {section.body}
                </Fragment>
              ))}
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
