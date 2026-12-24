import type { ReactNode } from "react";
import { k } from "@/components/site/kit";
import { cn } from "@/lib/utils";

export type Note = { title: string; text: ReactNode };

export function BandCard({
  id,
  title,
  intro,
  className,
  children,
}: {
  id: string;
  title: ReactNode;
  intro?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(k.panel, "flex min-w-0 flex-col overflow-clip", className)}
    >
      <div className={k.band}>
        <h2 id={id} className={k.bandTitle}>
          {title}
        </h2>
      </div>
      {intro ? (
        <p
          className={cn(
            k.body,
            "border-b border-border px-7 py-4 max-sm:px-4.5 [&+*>:first-child]:border-t-0",
          )}
        >
          {intro}
        </p>
      ) : null}
      {children}
    </section>
  );
}

export function NoteCard({
  notes,
  numbered = false,
  columns = false,
  ...card
}: Omit<Parameters<typeof BandCard>[0], "children"> & {
  notes: readonly Note[];
  numbered?: boolean;
  columns?: boolean;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <BandCard {...card}>
      <List role="list" className={cn(columns && "grid lg:grid-cols-2")}>
        {notes.map(({ title, text }, index) => (
          <li
            key={title}
            className={cn(
              "flex gap-3.5 border-t border-border px-7 py-5 first:border-t-0 max-sm:px-4.5 max-sm:py-4",
              columns &&
                "lg:odd:border-r lg:last:odd:col-span-2 lg:last:odd:border-r-0 lg:nth-2:border-t-0",
            )}
          >
            {numbered ? (
              <span
                aria-hidden
                className="grid size-7 flex-none place-items-center rounded-full bg-(--soft) text-[14px] font-semibold text-(--deep)"
              >
                {index + 1}
              </span>
            ) : null}
            <div className="grid min-w-0 content-start gap-1">
              <h3 className={cn("text-[16px]/6 font-semibold text-ink", numbered && "pt-0.5")}>
                {title}
              </h3>
              <p className={k.body}>{text}</p>
            </div>
          </li>
        ))}
      </List>
    </BandCard>
  );
}
