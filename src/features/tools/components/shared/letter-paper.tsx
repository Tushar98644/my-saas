import type { ReactNode } from "react";
import { k } from "@/components/site/kit";
import { cn } from "@/lib/utils";
import { HIT } from "./drawn";

const BLANK = /(\[[^[\]\n]+\])/;

export function PaperPanel({
  id,
  title,
  actions,
  className,
  children,
}: {
  id: string;
  title: string;
  actions: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[20px] bg-(--soft) p-6 pt-2.5 max-sm:p-3.5 max-sm:pt-2",
        className,
      )}
    >
      <div className="flex min-h-11 items-center justify-between gap-4 max-sm:pl-1">
        <h2 id={id} className={k.bandTitle}>
          {title}
        </h2>
        <div className="flex-none">{actions}</div>
      </div>
      {children}
    </section>
  );
}

export function Paper({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex-1 rounded-[10px] bg-surface px-11 py-9 text-[15.5px]/[1.65] break-words text-ink max-sm:px-5 max-sm:py-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function LetterText({ children }: { children: string }) {
  return children.split(BLANK).map((part, index) =>
    index % 2 ? (
      <mark key={index} className={cn(HIT, "-mx-0.5")}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
