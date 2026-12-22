"use client";

import { picture } from "@/lib/assets/pictures";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Logo } from "../ui/logo";
import { SAMPLE_RESUME } from "./sample-resume";
import type { BoardJob } from "../data/types";

type Field = { label: string; value: string; tall?: boolean; wide?: boolean };

// How applying works: the job opens on the company's own site, and the Otto extension fills that page.
// Nothing is sent from Otto; the visitor presses the company's own Submit button.
export function ApplyWindow({
  t,
  job,
  onClose,
  inline = false,
  play = true,
}: {
  t: Messages["board"]["sample"];
  job: BoardJob;
  onClose?: () => void;
  inline?: boolean;
  // It stands still until this is true.
  play?: boolean;
}) {
  const { company } = job;
  const fields = useMemo<Field[]>(() => {
    const slug = company
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return [
      { label: t.name, value: SAMPLE_RESUME.name },
      { label: t.email, value: "maya@example.com" },
      { label: t.phone, value: "+351 912 000 000" },
      { label: t.resume, value: `maya-chen-${slug}.pdf` },
      { label: "LinkedIn", value: "linkedin.com/in/maya-chen-sample", wide: inline },
      {
        label: fmt(t.question, { company }),
        value: fmt(t.answer, { company }),
        tall: true,
        wide: true,
      },
    ];
  }, [company, inline, t]);
  // The field being filled, from 1, and how much of it is written; those before it are full.
  const [{ step, chars }, setAt] = useState({ step: 0, chars: 0 });

  useEffect(() => {
    if (!play) return;
    let timer = 0;
    const write = (step: number, chars: number) => {
      setAt({ step, chars });
      const value = fields[step - 1]?.value;
      if (value === undefined) return;
      if (chars < value.length)
        timer = window.setTimeout(write, 22, step, chars + (value.length > 40 ? 4 : 1));
      else timer = window.setTimeout(write, 160, step + 1, 0);
    };
    timer = window.setTimeout(write, 900, 1, 0);
    return () => window.clearTimeout(timer);
  }, [fields, play]);

  const done = step > fields.length;

  return (
    <Frame inline={inline} onClose={onClose}>
      <div
        id={inline ? undefined : "apply-window"}
        className={cn(
          "absolute top-34 right-10 grid w-[min(880px,calc(100vw_-_480px))] min-w-140 animate-[board-rise_0.55s_cubic-bezier(0.2,0.8,0.2,1)_backwards] grid-cols-[minmax(0,1fr)_250px] grid-rows-[40px_auto] overflow-hidden rounded-[14px] bg-white shadow-pop",
          inline &&
            "b-browser-inline relative top-auto right-auto w-full min-w-0 animate-none grid-cols-[minmax(0,1fr)_210px] rounded-[20px] shadow-(--ring) @max-[600px]:grid-cols-1 @max-[600px]:grid-rows-[40px_auto_auto]",
        )}
        onClick={(e) => e.stopPropagation()}
        role={inline ? "img" : "dialog"}
        aria-label={fmt(t.window, { company })}
      >
        <div className="col-span-full flex items-center gap-3 border-b border-neutral-200 bg-[#f6f6f6] px-3">
          <span className="flex gap-1.5" aria-hidden>
            <i className="size-2.5 rounded-full bg-[#dadada]" />
            <i className="size-2.5 rounded-full bg-[#dadada]" />
            <i className="size-2.5 rounded-full bg-[#dadada]" />
          </span>
          <span className="mx-10 flex h-6.5 flex-1 items-center justify-center gap-1.5 rounded-[7px] bg-white text-[12.5px] text-neutral-600 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] @max-[600px]:mx-2 @max-[600px]:overflow-hidden @max-[600px]:text-[12px] @max-[600px]:whitespace-nowrap">
            <svg className="flex-none" width="10" height="11" viewBox="0 0 11 12" aria-hidden>
              <rect
                x="1"
                y="5"
                width="9"
                height="6.5"
                rx="1.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <path
                d="M3 5V3.6a2.5 2.5 0 0 1 5 0V5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
            {fmt(t.careers, { company })}
          </span>
          <span
            className="grid size-7 place-items-center rounded-[7px] bg-white shadow-[0_0_0_1.5px_var(--color-neutral-950)]"
            aria-hidden
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="rounded-sm"
              src={picture("/brand/otto-sensei-icon-66.webp")}
              alt=""
              width={18}
              height={18}
            />
          </span>
        </div>

        <div className="px-6 pt-5.5 pb-5 @max-[600px]:p-4">
          <div className="mb-4.5 flex items-center gap-3">
            <Logo company={job.company} src={job.logo} />
            <div>
              <div className="text-[18px] font-semibold tracking-[-0.01em]">{job.title}</div>
              <div className="text-[13px] text-neutral-600">
                {job.company}, {job.place}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-[1fr_1fr] gap-x-3.5 gap-y-3 in-[.b-browser-inline]:grid-cols-[minmax(0,3fr)_minmax(0,4fr)] in-[.b-browser-inline]:gap-x-2.5">
            {fields.map((f, i) => {
              const text = i + 1 < step ? f.value : i + 1 === step ? f.value.slice(0, chars) : "";
              return (
                <label key={f.label} className={cn(f.wide && "col-span-full")}>
                  <small className="text-[11.5px] font-semibold text-soft">{f.label}</small>
                  <div
                    className={cn(
                      "relative mt-0.75 min-h-8.5 rounded-lg border border-neutral-200 py-1.75 pr-11 pl-2.5 text-[13.5px] transition-[background-color,border-color] duration-300 in-[.b-browser-inline]:pr-2.5 in-[.b-browser-inline]:text-[13px] in-[.b-browser-inline]:wrap-anywhere",
                      f.tall && "min-h-18.5",
                      text === f.value &&
                        "border-neutral-300 bg-neutral-50 after:absolute after:top-2 after:right-2 after:text-[10.5px] after:font-semibold after:text-soft after:content-['Filled'] in-[.b-browser-inline]:shadow-[inset_3px_0_0_var(--color-pen-500)] in-[.b-browser-inline]:after:hidden",
                      step === i + 1 && "border-neutral-950! shadow-[0_0_0_3px_rgb(0_0_0/0.06)]!",
                    )}
                  >
                    <Held full={f.value}>{text}</Held>
                  </div>
                </label>
              );
            })}
          </div>
          <div className="mt-4.5 flex items-center justify-end gap-3.5">
            <span
              className={cn(
                "[font-family:var(--font-hand),cursive] text-[15px] leading-[1.35] text-alert opacity-0 transition-[opacity] duration-400",
                done && "opacity-100",
              )}
            >
              {t.youPress}
            </span>
            <span
              className={cn(
                "flex-none rounded-lg bg-[#3b3b3b] px-4 py-2.25 text-[13.5px] font-semibold text-white transition-[box-shadow] duration-300",
                done && "shadow-[0_0_0_3px_#fff,0_0_0_5px_var(--color-alert)]",
              )}
            >
              {t.submit}
            </span>
          </div>
        </div>

        <aside
          className="border-l border-neutral-200 bg-[#fcfcfc] p-3.5 text-[13px] in-[.b-browser-inline]:text-[12.5px] @max-[600px]:border-t @max-[600px]:border-l-0 @max-[600px]:border-neutral-200"
          aria-label={t.extension}
        >
          <header className="mb-3 flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="rounded-md"
              src={picture("/brand/otto-sensei-icon-66.webp")}
              alt=""
              width={22}
              height={22}
            />
            <b>Otto</b>
            <span className="ml-auto rounded-full px-2 py-px text-[11.5px] font-semibold text-neutral-600 shadow-[inset_0_0_0_1px_var(--color-neutral-200)]">
              {done ? t.done : t.filling}
            </span>
          </header>
          <ul className="flex flex-col gap-2.25">
            {[t.step1, fmt(t.step2, { company }), "LinkedIn", t.step4].map((label, i) => {
              // The fields each line covers: the first three, then one each.
              const at = i + 3;
              return (
                <li
                  key={label}
                  className={cn(
                    "flex items-start gap-2.25 text-soft transition-[color] duration-300 before:mt-0.5 before:size-3.5 before:flex-none before:rounded-full before:shadow-[inset_0_0_0_1.5px_#cfcfcf] before:transition-[background-color,box-shadow] before:duration-300",
                    step > at &&
                      "text-neutral-950 before:[background-color:var(--color-neutral-950)] before:bg-tick before:shadow-none",
                    step >= (i ? at : 1) &&
                      step <= at &&
                      "text-neutral-950 before:animate-[board-pulse_1s_ease-in-out_infinite] before:shadow-[inset_0_0_0_1.5px_var(--color-neutral-950)]",
                  )}
                >
                  {label}
                </li>
              );
            })}
          </ul>
          <p className="mt-3.5 text-[12.5px] text-neutral-600">
            <Held full={t.check}>{done ? t.check : t.reading}</Held>
          </p>
        </aside>
      </div>
    </Frame>
  );
}

// Words in the room the full text takes, so the window is as tall before Otto writes as after.
function Held({ full, children }: { full: string; children: string }) {
  return (
    <span className="grid *:[grid-area:1/1]">
      <span className="invisible">{full}</span>
      <span>{children}</span>
    </span>
  );
}

// In the tour the window floats over the board; on the extension page it sits in the page, and Otto's list goes under
// the form where the window is narrow.
function Frame({
  inline,
  onClose,
  children,
}: {
  inline: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  // Escape closes this window and leaves the job behind it open.
  useEffect(() => {
    if (inline) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose?.();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [inline, onClose]);
  if (inline) return <>{children}</>;
  return (
    <div
      id="apply-backdrop"
      className="fixed inset-0 z-64 animate-[board-fade_0.3s_ease-out_backwards] bg-[rgb(247_247_247/0.6)]"
      onClick={onClose}
    >
      {children}
    </div>
  );
}
