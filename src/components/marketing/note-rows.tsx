import type { ReactNode } from "react";
import { k } from "@/components/site/kit";
import { cn } from "@/lib/utils";

export type Note = { title: string; text: ReactNode };

// A row list of short notes: the title on the left, the text on the right from sm up.
export function NoteRows({
  notes,
  numbered = false,
  className,
}: {
  notes: readonly Note[];
  numbered?: boolean;
  className?: string;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <List role="list" className={cn(k.rows, className)}>
      {notes.map(({ title, text }, index) => (
        <li key={title} className="grid gap-2 py-6 sm:grid-cols-2 sm:gap-8">
          <h3 className="flex items-baseline gap-3 text-[17px]/7 font-semibold tracking-[-0.015em] text-ink">
            {numbered ? (
              <span aria-hidden className="font-mono text-xs text-subtle tabular-nums">
                {index + 1}
              </span>
            ) : null}
            {title}
          </h3>
          <p className="max-w-prose text-[15px]/[1.65] text-pretty text-muted">{text}</p>
        </li>
      ))}
    </List>
  );
}
