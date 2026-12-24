import type { ReactNode, Ref } from "react";
import type { Format } from "@/i18n/intl";
import { cn } from "@/lib/utils";
import { HIT, Mark } from "./drawn";
import { AnswerValue } from "./workbench";

function anyOf(words: readonly string[]): string {
  const sources = [...words]
    .sort((a, b) => b.length - a.length)
    .map((word) =>
      word
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\s+/g, "\\s+")
        .replace(/'/g, "['‘’]"),
    );
  return `(?<![\\p{L}\\p{N}])(${sources.join("|")})(?![\\p{L}\\p{N}])`;
}

export function MarkedText({ text, words }: { text: string; words: readonly string[] }) {
  if (words.length === 0) return text;
  return text.split(new RegExp(anyOf(words), "giu")).map((part, index) =>
    index % 2 ? (
      <mark key={index} className={HIT}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

const QUOTES = 3;
const END = /[.!?]$/;

export function quoteOf(text: string, words: readonly string[]): string {
  const body = text.replace(/\s+/g, " ").trim();
  const near = new RegExp(
    `(?:\\S{0,40}[^\\s.!?] ){0,8}\\S{0,40}${anyOf(words)}\\S{0,40}(?:(?<![.!?]) \\S{1,40}){0,8}`,
    "giu",
  );
  const parts = [...body.matchAll(near)].slice(0, QUOTES).map(({ 0: part, index }) => {
    const before = body.slice(0, index).trimEnd();
    const cut = before && !END.test(before) ? "… " : "";
    return `${cut}${part}${END.test(part) || index + part.length === body.length ? "" : " …"}`;
  });
  return parts.join(" ") || words.join(", ");
}

export function MarkedLine({
  kind,
  label,
  text,
  words,
  children,
}: {
  kind: "good" | "half" | "bad";
  label?: string;
  text: string;
  words: readonly string[];
  children?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <span className={label ? "mt-0.5" : "mt-1"}>
        <Mark kind={kind} />
      </span>
      <div className="flex min-w-0 flex-col gap-2.5">
        <div>
          {label ? <p className="text-[14px]/6 text-muted tabular-nums">{label}</p> : null}
          <p className="text-[15px]/7 wrap-anywhere text-ink">
            <MarkedText text={text} words={words} />
          </p>
        </div>
        {children}
      </div>
    </li>
  );
}

export function Verdict({
  found,
  clean,
  stale,
  className,
  ref,
}: {
  found: string | null;
  clean: string;
  stale?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  const hidden = stale ? "invisible" : undefined;
  return (
    <div ref={ref} tabIndex={-1} className="grid items-center outline-hidden *:[grid-area:1/1]">
      {found ? (
        <AnswerValue className={cn(className, hidden)}>{found}</AnswerValue>
      ) : (
        <p className={cn("flex items-start gap-3 text-[17px]/7 text-pretty text-ink", hidden)}>
          <span className="mt-1">
            <Mark kind="good" />
          </span>
          {clean}
        </p>
      )}
      {stale ? <p className="text-[15px]/6 text-pretty text-muted">{stale}</p> : null}
    </div>
  );
}

export function Count({
  count,
  text,
  format,
  className,
}: {
  count: number;
  text: string;
  format: Format;
  className?: string;
}) {
  const number = format.number(count);
  return (
    <p className={cn("flex min-w-0 flex-col", className)}>
      <span className="font-display text-[40px]/[1.1] tracking-[-0.015em] text-ink lining-nums max-sm:text-[34px]">
        {number}
      </span>{" "}
      <span className="text-[14px]/5 text-pretty text-muted">
        {text.replace(number, "").trim()}
      </span>
    </p>
  );
}
