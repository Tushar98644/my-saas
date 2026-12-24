import { CircleExclamationPoint } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";
import { SiteButton } from "@/components/site/button";
import { k } from "@/components/site/kit";
import { cn } from "@/lib/utils";

const BODY = "p-7 max-sm:p-4.5";
const FIELDS = "[--color-field:var(--bg)] [&_label]:text-[15px]";

export function WorkColumn({ live = false, ...props }: ComponentProps<"div"> & { live?: boolean }) {
  return (
    <div
      {...props}
      data-tool=""
      className={cn(
        "grid gap-5 max-sm:gap-4 lg:grid-cols-2",
        !live &&
          "lg:has-data-answer:items-start lg:has-data-answer:[&>form]:sticky lg:has-data-answer:[&>form]:top-19",
      )}
    />
  );
}

export function WorkForm({
  title,
  children,
  ...props
}: Omit<ComponentProps<"form">, "title"> & { title?: string }) {
  return (
    <form
      noValidate
      {...props}
      className={cn(k.panel, "flex min-w-0 flex-col overflow-clip", FIELDS)}
    >
      {title ? (
        <div className={k.band}>
          <h2 className={k.bandTitle}>{title}</h2>
        </div>
      ) : null}
      <div className={cn("flex flex-1 flex-col gap-6", BODY)}>{children}</div>
    </form>
  );
}

export function TwoInputs({
  actions,
  className,
  children,
  ...props
}: ComponentProps<"form"> & { actions: ReactNode }) {
  return (
    <form
      noValidate
      {...props}
      className={cn(k.panel, "flex min-w-0 flex-col overflow-clip", FIELDS, className)}
    >
      <div className="grid divide-border max-lg:divide-y lg:grid-cols-2 lg:divide-x">
        {children}
      </div>
      <div className="mt-auto px-6 pb-6 max-sm:px-4.5 max-sm:pb-4.5">{actions}</div>
    </form>
  );
}

type HalfProps = {
  id: string;
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

export function Answer({
  id,
  title,
  actions,
  example,
  live = true,
  className,
  children,
  ...props
}: HalfProps &
  Omit<ComponentProps<"section">, "title" | "id"> & {
    example?: string | null;
    live?: boolean;
  }) {
  if (example) {
    return (
      <ExamplePanel id={id} title={example} className={className}>
        <h3 className="text-[16px]/6 font-semibold text-ink">{title}</h3>
        {children}
      </ExamplePanel>
    );
  }
  return (
    <section
      aria-labelledby={id}
      aria-live={live ? "polite" : undefined}
      data-answer=""
      {...props}
      className={cn(
        k.panel,
        "flex min-w-0 scroll-mt-24 flex-col overflow-clip lg:scroll-mt-19",
        className,
      )}
    >
      <AnswerHead id={id} title={title} actions={actions} />
      <div className={cn("flex flex-1 flex-col gap-4", BODY)}>{children}</div>
    </section>
  );
}

export function ExamplePanel({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col rounded-[20px] bg-(--soft) p-6 pt-3 max-sm:p-4.5 max-sm:pt-3",
        className,
      )}
    >
      <h2 id={id} className={k.bandTitle}>
        {title}
      </h2>
      <div className="my-auto pt-4">
        <div className="flex flex-col gap-4 rounded-2xl bg-surface p-5 max-sm:p-4">{children}</div>
      </div>
    </section>
  );
}

function AnswerHead({ id, title, actions }: Omit<HalfProps, "children">) {
  return (
    <div className={k.band}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 id={id} className={k.bandTitle}>
          {title}
        </h2>
      </div>
      {actions ? <div className="flex flex-none items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AnswerValue({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      {...props}
      className={cn(
        "font-display text-[40px]/[1.12] tracking-[-0.015em] text-balance text-ink max-sm:text-[28px]",
        className,
      )}
    />
  );
}

export const ANSWER_LIST =
  "divide-y divide-border border-y border-border text-sm/6 text-ink *:py-2.5 in-data-tool:text-[15px]/6 in-data-tool:*:py-3";
export const ANSWER_NOTE =
  "text-[13px]/5 text-pretty text-muted tabular-nums in-data-tool:text-[14px]";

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

export function AnswerRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-4">
      <span className="min-w-0 text-pretty">{label}</span>
      <span className="flex-none text-right font-semibold tabular-nums">{children}</span>
    </li>
  );
}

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
        "grid cursor-pointer grid-cols-[auto_1fr] items-start gap-x-3 text-[15px]",
        !hint && "max-sm:min-h-11 max-sm:content-center",
      )}
    >
      <input
        type="checkbox"
        className="size-5.5 field-tick"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="font-medium text-ink">{label}</span>
      {hint ? <span className="col-start-2 mt-0.5 max-w-prose text-muted">{hint}</span> : null}
    </label>
  );
}

export function WorkError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-fail-ink">
      <CircleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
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

export const WORK_LINK =
  "relative rounded-sm font-medium text-ink underline decoration-border-strong underline-offset-4 transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:decoration-ink";

export function showAnswer(answer: HTMLElement | null): void {
  if (!answer) return;
  const { top } = answer.getBoundingClientRect();
  if (top < 0 || top > window.innerHeight * 0.6) answer.scrollIntoView({ block: "start" });
}
