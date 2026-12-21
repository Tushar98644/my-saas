// The board's paints as three shades that whatever wears one reads: --tag for a mark or a line, --tag-soft for a fill,
// --tag-ink for words on that fill.
export const PAINT = {
  blue: "[--tag:var(--paint-blue)] [--tag-soft:var(--paint-blue-soft)] [--tag-ink:var(--paint-blue-ink)]",
  sky: "[--tag:var(--paint-sky)] [--tag-soft:var(--paint-sky-soft)] [--tag-ink:var(--paint-sky-ink)]",
  iris: "[--tag:var(--paint-iris)] [--tag-soft:var(--paint-iris-soft)] [--tag-ink:var(--paint-iris-ink)]",
  pink: "[--tag:var(--paint-pink)] [--tag-soft:var(--paint-pink-soft)] [--tag-ink:var(--paint-pink-ink)]",
  coral:
    "[--tag:var(--paint-coral)] [--tag-soft:var(--paint-coral-soft)] [--tag-ink:var(--paint-coral-ink)]",
  plain: "[--tag:#a3a3a3] [--tag-soft:#f0f0f2] [--tag-ink:var(--ink-2)]",
} as const;

// How well a job fits, or where an application stands: a soft tag with a small mark of its paint.
export const TAG =
  "inline-flex flex-none items-center gap-1.75 rounded-full bg-(--tag-soft) pr-2.75 pl-2.25 text-[13.5px]/7 font-semibold whitespace-nowrap text-(--tag-ink) before:size-2.25 before:rounded-[3px] before:bg-(--tag)";

// A text box keeps its own line when it is clicked into: the caret shows where you are.
export const QUIET_FIELD =
  "not-aria-invalid:focus-visible:[box-shadow:inset_0_0_0_1px_var(--line-2)]!";
