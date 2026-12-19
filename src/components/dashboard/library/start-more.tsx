"use client";

import { useRouter } from "next/navigation";
import { useProTools } from "@/components/account/pro-tools";
import { formatImageSrc } from "@/components/formats/format-image-sources";
import { ROUTES } from "@/components/site/routes";
import { toast } from "@/components/ui/toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { isProTemplate, TEMPLATE_LIST } from "@/lib/pdf/templates";
import type { TemplateId } from "@/lib/resume/schema";
import s from "./start.module.css";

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
      <div className={s.two}>
        <section aria-labelledby="good-resume">
          <h2 id="good-resume" data-app-title="" className={s.title}>
            {start.checkTitle}
          </h2>
          <ul className={s.checks}>
            {CHECKS.map((id) => (
              <li key={id}>
                <svg viewBox="0 0 20 20" width={20} height={20} fill="none" aria-hidden>
                  <path
                    d="M4 10.5 8.2 15 16 5.5"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>
                  <b>{start.checks[id].title}</b>
                  {start.checks[id].text}
                </span>
              </li>
            ))}
          </ul>
        </section>
        {examples ? (
          <section aria-labelledby="examples">
            <h2 id="examples" data-app-title="" className={s.title}>
              {start.examplesTitle}
            </h2>
            <p className={s.lead}>{start.examplesText}</p>
            <ul className={s.roles}>
              {examples.roles.map(({ href, role }) => (
                <li key={href}>
                  <a href={href}>{role}</a>
                </li>
              ))}
            </ul>
            <a className={s.link} href={examples.all}>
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
  const pro = useProTools();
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
    <section aria-labelledby="templates">
      <h2 id="templates" data-app-title="" className={s.title}>
        {start.looksTitle}
      </h2>
      <p className={s.lead}>{start.looksText}</p>
      <ul className={s.looks}>
        {TEMPLATE_LIST.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-label={fmt(start.useLook, { name })}
              onClick={() => void open(id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
              <img
                src={formatImageSrc(id, 400)}
                srcSet={`${formatImageSrc(id, 400)} 400w, ${formatImageSrc(id, 600)} 600w`}
                sizes="180px"
                width={1200}
                height={1553}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <b>
                {name}
                {pro === false && isProTemplate(id) ? <em className={s.pro}>Pro</em> : null}
              </b>
              {start.looks[id]}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
