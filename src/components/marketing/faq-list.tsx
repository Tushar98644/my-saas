import type { ReactNode } from "react";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { cn } from "@/lib/utils";

export type FaqItem = { question: string; answer: ReactNode };

export function FaqList({ items, className }: { items: readonly FaqItem[]; className?: string }) {
  return (
    <div className={cn(k.rows, className)}>
      {items.map((item) => (
        <details key={item.question} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-4 text-[16px]/[1.4] font-medium tracking-[-0.005em] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            {item.question}
            <span
              aria-hidden
              className="-mr-1.5 grid size-6 flex-none place-items-center text-muted transition-[rotate] duration-200 group-open:rotate-45"
            >
              <Icon name="plus" />
            </span>
          </summary>
          <div className="max-w-[68ch] pb-6 text-[15px]/[1.65] text-pretty text-muted">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}
