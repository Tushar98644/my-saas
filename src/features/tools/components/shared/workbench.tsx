import { CircleExclamationPoint } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";
import { SiteButton } from "@/components/site/button";
import { k } from "@/components/site/kit";
import type { Format } from "@/i18n/intl";
import { cn } from "@/lib/utils";

// The parts every free tool is built from, so all of them share their edges, paddings and the places of their buttons
// (docs/design.md, Tool pages). A tool is one centred column: a white card for what goes in, then one for the answer
// (<WorkColumn><WorkForm/><Answer/></WorkColumn>). A tool that takes two long texts puts them side by side in
// <TwoInputs>. <Workbench> is one white sheet in two halves, for a wide answer (job match) and pages that aren't a tool.

const PAD = "p-6 max-sm:p-4";
// A half stays in view while the longer one beside it is read.
const STAYS = "lg:sticky lg:top-19";

const CARD = "p-8 max-sm:p-4.5";
const LABELS = "[&_label]:text-[15px]";

// `live` is for a tool that writes its answer while its form is filled in (a letter): the two cards stand side by side
// on a computer, so the letter is in view from the start.
export function WorkColumn({ live = false, ...props }: ComponentProps<"div"> & { live?: boolean }) {
  return (
    <div
      {...props}
      data-tool=""
      className={cn(
        "mx-auto grid gap-5 max-sm:gap-4",
        live ? "max-w-180 lg:max-w-270 lg:grid-cols-2" : "max-w-180 grid-cols-1",
      )}
    />
  );
}

// The white sheet. `wide` puts the answer under the form, for one that needs the whole width.
export function Workbench({ wide = false, ...props }: ComponentProps<"div"> & { wide?: boolean }) {
  return (
    <div
      {...props}
      data-halves={!wide || undefined}
      className={cn(k.panel, "group/work grid", !wide && "lg:grid-cols-2")}
    />
  );
}

export function WorkForm({ children, ...props }: ComponentProps<"form">) {
  return (
    <form
      noValidate
      {...props}
      className={cn(k.panel, "flex min-w-0 flex-col gap-6", CARD, LABELS)}
    >
      {children}
    </form>
  );
}

export function TwoInputs({
  actions,
  children,
  ...props
}: ComponentProps<"form"> & { actions: ReactNode }) {
  return (
    <form noValidate {...props} className={cn(k.panel, "flex flex-col gap-6", CARD, LABELS)}>
      <div className="grid gap-x-8 gap-y-7 lg:grid-cols-2">{children}</div>
      {actions}
    </form>
  );
}

// A long text's box, and the file box that takes its place: as tall as each other, so nothing under them moves when one
// changes, and clear of the page's bar when an error brings the reader back to them.
export const WORK_BOX = "h-36 min-h-36 scroll-mt-40 sm:h-60 sm:min-h-60";

type HalfProps = {
  id: string;
  title: ReactNode;
  tag?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

// One half of an answer, named by its title. An answer with two of them (job match) is a <Workbench> of its own.
export function WorkHalf({
  id,
  title,
  tag,
  actions,
  className,
  children,
  ...props
}: HalfProps & Omit<ComponentProps<"section">, "title" | "id">) {
  return (
    <section
      aria-labelledby={id}
      {...props}
      className={cn(
        "min-w-0 border-border not-first:border-t lg:group-data-halves/work:not-first:border-t-0 lg:group-data-halves/work:not-first:border-l",
        className,
      )}
    >
      <div className={cn("flex flex-col gap-4", PAD, STAYS)}>
        <AnswerHead id={id} title={title} tag={tag} actions={actions} />
        {children}
      </div>
    </section>
  );
}

// The answer to the form before it, in a card of its own. Until there is one, `example` names what is shown instead:
// a quiet section on the page itself. `live` reads each change out: turn it off for long text that changes as you
// type, and say one short line with role="status" instead.
export function Answer({
  id,
  title,
  actions,
  example,
  live = true,
  className,
  children,
  ...props
}: Omit<HalfProps, "tag"> &
  Omit<ComponentProps<"section">, "title" | "id"> & { example?: string | null; live?: boolean }) {
  return (
    <section
      aria-labelledby={id}
      aria-live={live ? "polite" : undefined}
      {...props}
      className={cn(
        "flex min-w-0 scroll-mt-24 flex-col gap-4",
        example ? "mt-9 max-sm:mt-6" : cn(k.panel, CARD),
        className,
      )}
    >
      {example ? (
        <>
          <h2 id={id} className={k.h2}>
            {example}
          </h2>
          <h3 className="text-[16px]/6 font-semibold text-ink">{title}</h3>
        </>
      ) : (
        <AnswerHead id={id} title={title} actions={actions} />
      )}
      {children}
    </section>
  );
}

// The answer's title, "Example" beside it while nothing of the visitor's own is shown, and its buttons (Copy) at the end
// of the row. The row is as tall as a button and reaches into the padding above it, so the title stays on the line of the
// form's first label with or without one.
function AnswerHead({ id, title, tag, actions }: Omit<HalfProps, "children">) {
  return (
    <div
      className={cn(
        "-mt-2.25 flex min-h-9.5 items-center gap-2.5 max-sm:-mt-1 max-sm:min-h-11",
        !actions && "-mb-2.25 max-sm:-mb-3",
      )}
    >
      <h2 id={id} className="min-w-0 text-[16px]/6 font-semibold text-ink">
        {title}
      </h2>
      {tag}
      {actions ? <div className="ml-auto flex flex-none items-center gap-2">{actions}</div> : null}
    </div>
  );
}

// Beside the title of an answer that isn't the visitor's own yet.
export function ExampleTag({ className, children }: { className?: string; children: string }) {
  return (
    <span
      className={cn(
        "flex-none rounded-full bg-(--accent-soft) px-2.5 py-0.5 text-[13px]/5 font-medium text-(--accent-ink)",
        className,
      )}
    >
      {children}
    </span>
  );
}

// The one thing the answer comes down to: a date, an amount, a verdict.
export function AnswerValue({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      {...props}
      className={cn(
        "font-display text-[34px]/[1.15] text-balance text-ink max-sm:text-[26px]",
        className,
      )}
    />
  );
}

// Rows between hairlines (each <li> gets its own space), and small print: a size larger on a tool's own page
// (data-tool) than in the small previews on /free-tools.
export const ANSWER_LIST =
  "divide-y divide-border border-y border-border text-sm/6 text-ink *:py-2.5 in-data-tool:text-[15px]/6 in-data-tool:*:py-3";
export const ANSWER_NOTE =
  "text-[13px]/5 text-pretty text-muted tabular-nums in-data-tool:text-[14px]";

// A part of the answer under its own small heading, with its small print.
export function AnswerPart({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="mt-2 flex flex-col gap-2">
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      {children}
      {note ? <p className={ANSWER_NOTE}>{note}</p> : null}
    </section>
  );
}

// A fact in an <ul className={ANSWER_LIST}>: what it is, and the number or date at the end of the line.
export function AnswerRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-4">
      <span className="min-w-0 text-pretty">{label}</span>
      <span className="flex-none text-right font-semibold tabular-nums">{children}</span>
    </li>
  );
}

// The tool's buttons, always in this order and place: the main one, then the example (or what clears it). `problem` says
// above them why a press gave no answer (no connection, too many checks).
export function WorkActions({
  submit,
  submitRef,
  loading,
  problem,
  example,
}: {
  submit?: string;
  submitRef?: Ref<HTMLButtonElement>;
  loading?: boolean;
  problem?: ReactNode;
  example?: { label: string } & Omit<ComponentProps<"button">, "children">;
}) {
  const { label, ...props } = example ?? { label: null };
  return (
    <div className="flex flex-col gap-3">
      {problem ? <WorkError>{problem}</WorkError> : null}
      <div className="flex flex-wrap items-center gap-2.5 max-sm:flex-col max-sm:items-stretch">
        {submit ? (
          // Wide enough for its spinner too, so the button beside it stays where it is, and black while it works.
          <SiteButton
            ref={submitRef}
            type="submit"
            size="lg"
            loading={loading}
            className={cn("sm:min-w-51", loading && "disabled:opacity-100")}
          >
            {submit}
          </SiteButton>
        ) : null}
        {label ? (
          <SiteButton variant="quiet" size="lg" {...props}>
            {label}
          </SiteButton>
        ) : null}
      </div>
    </div>
  );
}

// A text box's help on the left and, once something is in it, how much on the right. The count's place is kept from the
// start, so the help doesn't wrap when it comes.
export function FieldHint({
  text,
  length,
  max,
  format,
}: {
  text: string;
  length: number;
  max: number;
  format: Format;
}) {
  const most = format.number(max);
  return (
    <span className="flex items-start justify-between gap-4">
      <span>{text}</span>
      <span className="grid flex-none text-right whitespace-nowrap tabular-nums *:[grid-area:1/1]">
        <span className="invisible">
          {most} / {most}
        </span>
        {length > 0 ? (
          <span className={cn(length > max && "font-medium text-fail-ink")}>
            {format.number(length)} / {most}
          </span>
        ) : null}
      </span>
    </span>
  );
}

// A choice to tick, with what it means under it.
export function WorkCheck({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={cn(
        "grid grid-cols-[auto_1fr] items-start gap-x-2.5 text-[15px]",
        !hint && "max-sm:min-h-11 max-sm:content-center",
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 size-4 accent-current"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="font-medium text-ink">{label}</span>
      {hint ? <span className="col-start-2 mt-0.5 max-w-prose text-muted">{hint}</span> : null}
    </label>
  );
}

// What is wrong with an input that isn't a <Field> (a dropped file); a <Field> draws its own the same way. It takes the
// hint's place, so nothing under it moves.
export function WorkError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-fail-ink">
      <CircleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

// A plain line at the top of an answer that is out of date, and the way to a new one (`form`: the form's id).
export function StaleNote({ text, again, form }: { text: string; again: string; form: string }) {
  return (
    <p role="status" className="text-sm/6 text-pretty text-muted">
      <StaleWords text={text} again={again} form={form} />
    </p>
  );
}

export function StaleWords({ text, again, form }: { text: string; again: string; form: string }) {
  return (
    <>
      {text}{" "}
      <button type="submit" form={form} className={WORK_LINK}>
        {again}
      </button>
    </>
  );
}

// A link or a small act inside a line of text.
export const WORK_LINK =
  "relative rounded-sm font-medium text-ink underline decoration-border-strong underline-offset-4 transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:decoration-ink";

// Brings a new answer into view: it sits under the form.
export function showAnswer(answer: HTMLElement | null): void {
  if (!answer) return;
  const { top } = answer.getBoundingClientRect();
  if (top < 0 || top > window.innerHeight * 0.6) answer.scrollIntoView({ block: "start" });
}
