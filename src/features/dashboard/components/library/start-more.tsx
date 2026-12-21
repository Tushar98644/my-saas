"use client";

import { useRouter } from "next/navigation";
import { formatImageSrc } from "@/features/resume/components/formats/format-image-sources";
import { ROUTES } from "@/components/site/routes";
import { toast } from "@/components/ui/toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { TemplateId } from "@/features/resume/lib/schema";
import { TEXT_LINK } from "../text-link";
import { Looks, StartHead } from "./looks";

export type ExampleLinks = {
  roles: readonly { href: string; role: string }[];
  all: string;
  count: number;
};

const CHECKS = ["contact", "sections", "results", "dates", "layout"] as const;

// Under the ways in, while there's no resume to show: looks to start from, what a good resume has, and whole examples.
export function StartMore({ examples }: { examples?: ExampleLinks }) {
  const { start } = useMessages("dashboard");
  const format = useFormat();
  return (
    <>
      <Templates />
      <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-x-16 gap-y-12 max-[1000px]:grid-cols-1 max-sm:gap-10">
        <section aria-labelledby="good-resume">
          <StartHead id="good-resume" title={start.checkTitle} />
          <ul className="mt-5 grid gap-[18px]">
            {CHECKS.map((id) => (
              <li
                key={id}
                className="grid grid-cols-[20px_minmax(0,1fr)] gap-3.5 text-[14.5px] leading-[1.55] text-pretty text-(--ink-2)"
              >
                <svg
                  viewBox="0 0 20 20"
                  width={20}
                  height={20}
                  fill="none"
                  aria-hidden
                  className="mt-0.5 stroke-(--paint-coral)"
                >
                  <path
                    d="M4 10.5 8.2 15 16 5.5"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>
                  <b className="block text-[15.5px] font-semibold text-(--ink)">
                    {start.checks[id].title}
                  </b>
                  {start.checks[id].text}
                </span>
              </li>
            ))}
          </ul>
        </section>
        {examples ? (
          <section aria-labelledby="examples">
            <StartHead id="examples" title={start.examplesTitle} lead={start.examplesText} />
            <ul className="mt-5 flex flex-wrap gap-2">
              {examples.roles.map(({ href, role }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-[14.5px] font-medium text-(--ink) inset-ring inset-ring-(--line-2) hover:inset-ring-(--ink) max-sm:min-h-11 pointer-coarse:min-h-11"
                  >
                    {role}
                  </a>
                </li>
              ))}
            </ul>
            <a
              className={`${TEXT_LINK} mt-1.5 inline-flex min-h-11 items-center`}
              href={examples.all}
            >
              {fmt(start.examplesAll, { count: format.number(examples.count) })}
            </a>
          </section>
        ) : null}
      </div>
    </>
  );
}

function Templates() {
  const { start, errors } = useMessages("dashboard");
  const router = useRouter();

  async function open(id: TemplateId) {
    try {
      const { startInFormat } = await import("./start-format");
      if (await startInFormat(id, () => void open(id))) router.push(ROUTES.studio);
    } catch {
      toast({ title: errors.cantOpenStudio, description: errors.generic, variant: "error" });
    }
  }

  return (
    <Looks
      id="templates"
      title={start.looksTitle}
      lead={start.looksText}
      label={(name) => fmt(start.useLook, { name })}
      onPick={(id) => void open(id)}
      picture={(id, className) => (
        // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
        <img
          src={formatImageSrc(id, 400)}
          srcSet={`${formatImageSrc(id, 400)} 400w, ${formatImageSrc(id, 600)} 600w`}
          sizes="180px"
          width={1200}
          height={1553}
          alt=""
          loading="lazy"
          decoding="async"
          className={className}
        />
      )}
    />
  );
}
