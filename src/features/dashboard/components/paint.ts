export const PAINT = {
  blue: "[--tag:var(--paint-blue)] [--tag-soft:var(--paint-blue-soft)] [--tag-ink:var(--paint-blue-ink)]",
  sky: "[--tag:var(--paint-sky)] [--tag-soft:var(--paint-sky-soft)] [--tag-ink:var(--paint-sky-ink)]",
  iris: "[--tag:var(--paint-iris)] [--tag-soft:var(--paint-iris-soft)] [--tag-ink:var(--paint-iris-ink)]",
  pink: "[--tag:var(--paint-pink)] [--tag-soft:var(--paint-pink-soft)] [--tag-ink:var(--paint-pink-ink)]",
  coral:
    "[--tag:var(--paint-coral)] [--tag-soft:var(--paint-coral-soft)] [--tag-ink:var(--paint-coral-ink)]",
  plain: "[--tag:#a3a3a3] [--tag-soft:#f0f0f2] [--tag-ink:var(--ink-2)]",
} as const;

export const TAG =
  "inline-flex flex-none items-center gap-1.75 rounded-full bg-(--tag-soft) pr-2.75 pl-2.25 text-[13.5px]/7 font-semibold whitespace-nowrap text-(--tag-ink) before:size-2.25 before:rounded-[3px] before:bg-(--tag)";
