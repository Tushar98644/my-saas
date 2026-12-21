// Class lists more than one public page uses. Tokens (--fw, --ring…) are in site.css.
export const k = {
  h2: "[font-family:var(--title)] text-[30px]/[1.15] font-normal tracking-[-0.015em] text-balance text-ink [font-size-adjust:0.425] max-sm:text-[27px]",
  lead: "text-[16px]/[1.55] text-pretty text-muted [&_:is(b,strong)]:font-medium [&_:is(b,strong)]:text-ink",
  body: "text-[15px]/[1.6] text-pretty text-muted",
  note: "font-sans text-[13.5px]/[1.5] text-muted",
  eyebrow: "inline-flex items-center gap-2 font-sans text-[14px]/[1.4] font-medium text-accent",
  small: "font-sans text-[13px]/[1.4] font-medium text-subtle",
  // A page's title on the left, its picture on the right.
  hero: "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-10 gap-y-3 max-sm:grid-cols-1",
  heroText: "grid justify-items-start gap-2",
  // Hairline rows: notes, questions, links.
  rows: "border-t border-border *:border-b *:border-border",
  // One white card split by hairlines; each is drawn a pixel past its cell, so the card's edge hides the last ones.
  cells:
    "grid overflow-hidden rounded-2xl bg-surface shadow-(--ring) *:relative *:flex *:min-w-0 *:flex-col *:after:pointer-events-none *:after:absolute *:after:top-0 *:after:-right-px *:after:-bottom-px *:after:left-0 *:after:z-1 *:after:border-r *:after:border-b *:after:border-border max-sm:*:after:border-r-0",
  cell: "flex flex-1 flex-col gap-1.5 px-6 pt-5.5 pb-6 max-sm:px-4 max-sm:pt-[18px] max-sm:pb-5",
  cellLink:
    "transition-colors duration-200 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent",
  cellTitle:
    "max-w-[34ch] text-[16px]/[1.4] font-semibold tracking-[-0.005em] text-balance text-ink",
  cellText: "max-w-[56ch] text-[14.5px]/[1.5] text-pretty text-muted",
  card: "relative flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-2 transition-colors duration-200 hover:border-(--line-2)",
  panel: "relative isolate rounded-[20px] bg-surface shadow-(--ring)",
  // The closing call to action: Otto, the title over its note, the button at the end of the row.
  cta: "relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 rounded-[20px] bg-surface px-8 py-6.5 shadow-(--ring) max-sm:grid-cols-[60px_minmax(0,1fr)] max-sm:gap-x-3.5 max-sm:px-[18px] max-sm:py-5",
  ctaOtto: "row-span-2 row-start-1 size-21 max-sm:size-15",
  ctaTitle: "col-start-2 self-end",
  ctaAction:
    "col-start-3 row-span-2 row-start-1 max-sm:col-[1/span_2] max-sm:row-auto max-sm:mt-3 max-sm:w-full",
  ctaNote: "col-start-2 max-w-prose self-start text-sm/6 text-pretty",
} as const;
