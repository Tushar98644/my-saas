import { ToolSection } from "@/components/marketing/section";
import type { ProductMessages } from "@/components/marketing/product-copy";
import type { ApplicationsMessages } from "@/features/dashboard/components/i18n";
import { ExampleTag } from "@/features/tools/components/shared/workbench";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";

type SampleCard = {
  role: keyof ProductMessages["tracker"]["board"]["roles"];
  company: string;
  // Days at its stage.
  days?: number;
  sent?: true;
  followUp?: "due" | Date;
  interview?: Date;
};

const day = (date: number) => new Date(Date.UTC(2027, 0, date, 12));

const STAGES = {
  to_apply: [
    { role: "product", company: "Quillstack", days: 2 },
    { role: "analyst", company: "Corlane Health", days: 5 },
  ],
  applied: [
    { role: "analyst", company: "Tidewater Payments", days: 8, sent: true, followUp: "due" },
    { role: "senior", company: "Fernway Logistics", days: 2, sent: true, followUp: day(16) },
  ],
  interview: [{ role: "operations", company: "Brightkart", sent: true, interview: day(14) }],
  offer: [{ role: "analyst", company: "Skyquill", days: 1, sent: true }],
} as const satisfies Partial<
  Record<keyof ApplicationsMessages["board"]["columns"], readonly SampleCard[]>
>;

// The board's own two icons (Lucide's file-text and bell), which only client components can import.
const SHAPES = {
  resume: "M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M14 2v6h6M8 13h8M8 17h8",
  bell: "M10.3 21a2 2 0 0 0 3.4 0M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3",
};

function FactIcon({ name }: { name: keyof typeof SHAPES }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-3.5 flex-none fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d={SHAPES[name]} />
    </svg>
  );
}

// The board of applications (features/applications/components/board) with made-up jobs on it: its stages, its cards and
// its words, without what only a signed-in person can press.
export function SampleBoard({
  t,
  app,
  format,
}: {
  t: ProductMessages["tracker"]["board"];
  app: ApplicationsMessages;
  format: Format;
}) {
  const card = ({ role, company, days, sent, followUp, interview }: SampleCard) => (
    <li
      key={company}
      className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3"
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden
          className="grid size-8.5 flex-none place-items-center rounded-[9px] bg-(--surface-3) text-[14px] font-medium text-muted"
        >
          {company[0]}
        </span>
        <div className="min-w-0">
          <h4 className="text-[14.5px]/4.75 font-semibold text-ink">{t.roles[role]}</h4>
          <p className="text-[13.5px]/4.5 text-muted">{company}</p>
        </div>
      </div>
      {interview ? (
        <p className="flex items-center gap-2.5 rounded-[9px] bg-(--accent-soft) p-1.5 text-[13px]/4.25 text-muted">
          <span className="grid w-9 flex-none rounded-[7px] bg-surface py-0.5 text-center">
            <span className="text-[11px]/3.5 font-medium">
              {format.date(interview, { month: "short" })}
            </span>
            <b className="text-[15px]/4.5 font-semibold text-ink tabular-nums">
              {interview.getUTCDate()}
            </b>
          </span>
          <span>
            <b className="block font-semibold text-ink first-letter:uppercase">
              {format.relativeTime(3, "day")}
            </b>
            {fmt(app.when.interviewOn, { day: format.date(interview, { weekday: "long" }) })}
          </span>
        </p>
      ) : null}
      <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px]/5 text-muted">
        {sent ? (
          <span className="flex items-center gap-1.5">
            <FactIcon name="resume" />
            {t.resume}
          </span>
        ) : null}
        {days ? (
          <span className="first-letter:uppercase">{format.relativeTime(-days, "day")}</span>
        ) : null}
      </p>
      {followUp ? (
        <p className="flex items-center gap-1.5 text-[13px]/5 font-medium text-accent">
          <FactIcon name="bell" />
          {followUp === "due"
            ? app.card.followUp
            : fmt(app.card.followUpOn, {
                day: format.date(followUp, { month: "short", day: "numeric" }),
              })}
        </p>
      ) : null}
    </li>
  );

  return (
    <ToolSection
      id="board-title"
      title={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {app.page.boardHeading}
          <ExampleTag className="font-sans tracking-normal [font-size-adjust:none]">
            {t.example}
          </ExampleTag>
        </span>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(STAGES) as (keyof typeof STAGES)[]).map((stage) => (
          <div key={stage} className="min-w-0 rounded-2xl bg-(--surface-3) p-2">
            <h3 className="px-2 pt-1 pb-2.5 text-[15px]/5.5 font-semibold text-ink">
              {app.board.columns[stage]}{" "}
              <span className="ml-1 font-normal text-muted tabular-nums max-sm:hidden">
                {format.number(STAGES[stage].length)}
              </span>
            </h3>
            <ul role="list" className="grid gap-2 max-sm:*:not-first:hidden">
              {STAGES[stage].map(card)}
            </ul>
          </div>
        ))}
      </div>
    </ToolSection>
  );
}
