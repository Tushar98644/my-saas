import type { ReactNode } from "react";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import type { RoleExample } from "@/content/examples";
import { sectionHeadingIn } from "@/features/resume/lib/labels";
import { lintBullet } from "@/features/resume/lib/lint/bullets";
import { HIT, Mark } from "@/features/tools/components/shared/drawn";
import type { ContentLang } from "@/i18n/languages";
import { cn } from "@/lib/utils";

type SampleWords = {
  example: string;
  before: string;
  after: string;
  note: string;
  checks: readonly string[];
};

const SHEET = "rounded-2xl bg-surface p-5 max-sm:p-4";

function Heading({ children }: { children: string }) {
  return (
    <p className="mt-4 border-b border-border-strong/50 pb-1 text-[14px]/5 font-semibold text-ink">
      {children}
    </p>
  );
}

function Lines({ children }: { children: ReactNode }) {
  return <ul className="mt-1.5 grid list-disc gap-1 pl-4.5">{children}</ul>;
}

export function SampleStudio({
  example,
  lang,
  t,
}: {
  example: RoleExample;
  lang: ContentLang;
  t: SampleWords;
}) {
  const { basics, summary, experience = [] } = example.resume;
  const { weak, strong } = example.lines[0]!;
  const found = lintBullet(weak, { kind: "work", lang })[0]?.match ?? "";
  const [head = "", ...tail] = found ? weak.split(found) : [weak];
  return (
    <section
      aria-labelledby="sample-title"
      className="overflow-clip rounded-[20px] bg-(--soft) px-6 pt-3 max-sm:px-3.5"
    >
      <h2 id="sample-title" className={k.bandTitle}>
        {t.example}
      </h2>
      <div className="grid gap-5 pt-4 max-sm:gap-3.5 lg:h-112 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-t-[10px] bg-surface px-10 pt-7 text-[13.5px]/[1.5] text-ink max-lg:order-last max-lg:max-h-96 max-sm:px-5 max-sm:pt-5">
          <p className="text-center font-display text-[26px]/[1.15] tracking-[-0.01em]">
            {basics.name}
          </p>
          <p className="mt-0.5 text-center">{basics.headline}</p>
          <p className="text-center text-[12.5px] text-muted">
            {[basics.location, basics.email, basics.phone].map((contact) => (
              <span key={contact} className="inline-block px-1.5">
                {contact}
              </span>
            ))}
          </p>
          <Heading>{sectionHeadingIn("summary", lang)}</Heading>
          <p className="mt-1.5">{summary}</p>
          <Heading>{sectionHeadingIn("experience", lang)}</Heading>
          {experience.map((job, index) => (
            <div key={job.company} className="mt-2">
              <p className="flex justify-between gap-4">
                <b className="font-semibold">{job.company}</b>
                <span className="flex-none text-muted">
                  {job.startDate} – {job.endDate}
                </span>
              </p>
              <p>{job.title}</p>
              <Lines>
                {index === 0 ? (
                  <li>
                    {head}
                    {found ? <mark className={HIT}>{found}</mark> : null}
                    {tail.join(found)}
                    <span
                      aria-hidden
                      className="ml-0.5 inline-block h-4 w-px bg-ink align-[-3px]"
                    />
                  </li>
                ) : null}
                {job.bullets.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </Lines>
            </div>
          ))}
        </div>
        <div className="grid content-start gap-5 max-sm:gap-3.5 lg:pb-6">
          <div className={SHEET}>
            <p className="text-[14px]/5 font-semibold text-muted">{t.before}</p>
            <p className="mt-1 text-[15px]/[1.5] text-ink">{weak}</p>
            <p className="mt-2.5 flex gap-2.5 text-[14px]/5 text-(--deep)">
              <Mark kind="half" />
              {t.note}
            </p>
            <div className="mt-4 border-t border-border pt-3.5">
              <p className="flex items-center gap-2 text-[14px]/5 font-semibold text-(--deep)">
                <Mark kind="good" />
                {t.after}
              </p>
              <p className="mt-1.5 text-[15px]/[1.5] text-ink">{strong}</p>
            </div>
          </div>
          <ul className={cn(SHEET, "grid gap-2.5 text-[14.5px]/5 text-ink")}>
            {t.checks.map((check) => (
              <li key={check} className="flex items-center gap-2.5">
                <Icon name="check" className="size-4 flex-none text-(--deep)" />
                {check}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
