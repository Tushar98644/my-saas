"use client";

import type { ReactNode } from "react";
import { useProTools } from "@/features/account/components/upgrade/pro-tools";
import { useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { isProTemplate, TEMPLATE_LIST } from "@/features/resume/lib/pdf/templates";
import type { TemplateId } from "@/features/resume/lib/schema";

export function ProTag() {
  return (
    <em className="ml-2 rounded-full bg-(--paint-blue-soft) px-2 py-px text-[12px] leading-[18px] font-medium text-(--paint-blue-ink) not-italic">
      Pro
    </em>
  );
}

export function StartHead({ id, title, lead }: { id: string; title: string; lead?: string }) {
  return (
    <>
      <h2
        id={id}
        data-app-title=""
        className="text-[30px] leading-[1.15] text-(--ink) max-sm:text-[27px]"
      >
        {title}
      </h2>
      {lead ? (
        <p className="mt-1.5 max-w-[62ch] text-[15.5px] leading-[1.55] text-(--ink-2)">{lead}</p>
      ) : null}
    </>
  );
}

// The six formats side by side, each a button. On a phone two fit across, so a page shows its top half.
export function Looks({
  now,
  label,
  onPick,
  picture,
  ...head
}: {
  id: string;
  title: string;
  lead: string;
  now?: TemplateId;
  label: (name: string) => string;
  onPick: (id: TemplateId) => void;
  picture: (id: TemplateId, className: string) => ReactNode;
}) {
  const { library, start } = useMessages("dashboard");
  const pro = useProTools();
  return (
    <section aria-labelledby={head.id}>
      <StartHead {...head} />
      <ul className="mt-5 grid grid-cols-6 gap-5 max-[1000px]:grid-cols-3 max-[1000px]:gap-x-[18px] max-[1000px]:gap-y-[26px] max-sm:grid-cols-2 max-sm:gap-x-3.5 max-sm:gap-y-[22px]">
        {TEMPLATE_LIST.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-label={label(name)}
              onClick={() => onPick(id)}
              className="group block w-full text-left text-[13.5px] leading-[1.45] text-(--ink-2) focus-visible:rounded-[10px] focus-visible:outline-offset-5"
            >
              {picture(
                id,
                cn(
                  "w-full rounded-[10px] bg-white object-cover object-top [transition:box-shadow_0.15s] max-sm:aspect-[1/0.92]",
                  id === now
                    ? "shadow-[0_0_0_2px_var(--paint-sky)]"
                    : "shadow-line group-hover:shadow-[0_0_0_2px_var(--paint-blue)]",
                ),
              )}
              <b className="mt-[11px] mb-px flex items-center text-[15px] font-semibold text-(--ink)">
                {name}
                {pro === false && isProTemplate(id) ? <ProTag /> : null}
              </b>
              {id === now ? library.lookNow : start.looks[id]}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
