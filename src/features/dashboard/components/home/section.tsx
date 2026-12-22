import { ViewLink } from "@/features/dashboard/components/view-link";
import type { ReactNode } from "react";
import { TEXT_LINK } from "../text-link";

export const HOME_LINK = `${TEXT_LINK} inline-flex min-h-8 items-center pointer-coarse:min-h-11`;
export const HOME_CARD = "mt-3.5 overflow-hidden rounded-[18px] bg-white shadow-line";

// One part of Home: its title, the way to the whole list beside it, then its card.
export function HomeSection({
  id,
  title,
  all,
  children,
}: {
  id: string;
  title: string;
  all?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <h2 id={id} data-app-title="" className="text-[26px] leading-[1.2] text-(--ink)">
          {title}
        </h2>
        {all ? (
          <ViewLink href={all.href} className={HOME_LINK}>
            {all.label}
          </ViewLink>
        ) : null}
      </div>
      {children}
    </section>
  );
}
