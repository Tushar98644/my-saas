"use client";

import { useEffect, useState, type ReactNode } from "react";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { Logo } from "./logo";
import { SAMPLE_RESUME } from "./sample-resume";
import type { BoardJob } from "./types";
import { useBoardWords } from "./words";

type Field = { label: string; value: string; tall?: boolean };

// How applying works: the job opens on the company's own site, and the Otto extension fills that page.
// Nothing is sent from Otto; the visitor presses the company's own Submit button.
export function ApplyWindow({
  job,
  onClose,
  inline = false,
}: {
  job: BoardJob;
  onClose?: () => void;
  inline?: boolean;
}) {
  const { t: words } = useBoardWords();
  const t = words.sample;
  const { company } = job;
  const slug = job.company
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fields: Field[] = [
    { label: t.name, value: SAMPLE_RESUME.name },
    { label: t.email, value: "maya.chen@example.com" },
    { label: t.phone, value: "+351 912 000 000" },
    { label: t.resume, value: `maya-chen-${slug}.pdf` },
    { label: "LinkedIn", value: "linkedin.com/in/maya-chen-sample" },
    {
      label: fmt(t.question, { company }),
      value: fmt(t.answer, { company }),
      tall: true,
    },
  ];
  const [filled, setFilled] = useState<string[]>(fields.map(() => ""));
  const [step, setStep] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      await sleep(900);
      for (let f = 0; f < fields.length && !cancelled; f++) {
        setStep(f + 1);
        const value = fields[f]!.value;
        const stride = value.length > 40 ? 4 : 1;
        for (let i = stride; !cancelled; i += stride) {
          setFilled((all) => all.map((v, k) => (k === f ? value.slice(0, i) : v)));
          if (i >= value.length) break;
          await sleep(22);
        }
        await sleep(160);
      }
      if (!cancelled) setStep(fields.length + 1);
    };
    void run();
    return () => {
      cancelled = true;
    };
    // The fields are fixed for the job; restart only when the job changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id]);

  const done = step > fields.length;

  return (
    <Frame inline={inline} onClose={onClose}>
      <div
        id={inline ? undefined : "apply-window"}
        className={cn(s.browser, inline && s.browserInline)}
        onClick={(e) => e.stopPropagation()}
        role={inline ? "img" : "dialog"}
        aria-label={fmt(t.window, { company })}
      >
        <div className={s.chrome}>
          <span className={s.lights} aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className={s.url}>
            <svg width="10" height="11" viewBox="0 0 11 12" aria-hidden>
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
          <span className={s.extIcon} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/otto-sensei-icon-512.png" alt="" width={18} height={18} />
          </span>
        </div>

        <div className={s.page}>
          <div className={s.pageHead}>
            <Logo company={job.company} src={job.logo} />
            <div>
              <div className={s.pageTitle}>{job.title}</div>
              <div className={s.pageSub}>
                {job.company}, {job.place}
              </div>
            </div>
          </div>
          <div className={s.formGrid}>
            {fields.map((f, i) => (
              <label key={f.label} className={cn(s.ff, f.tall && s.span2)}>
                <small>{f.label}</small>
                <div
                  className={cn(
                    s.inp,
                    f.tall && s.tall,
                    filled[i] === f.value && s.done,
                    step === i + 1 && s.typing,
                  )}
                >
                  {filled[i]}
                </div>
              </label>
            ))}
          </div>
          <div className={s.submitRow}>
            <span className={cn(s.hand, s.youNote, done && s.on)}>{t.youPress}</span>
            <span className={cn(s.submit, done && s.ready)}>{t.submit}</span>
          </div>
        </div>

        <aside className={s.ext} aria-label={t.extension}>
          <header>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/otto-sensei-icon-512.png" alt="" width={22} height={22} />
            <b>Otto</b>
            <span>{done ? t.done : t.filling}</span>
          </header>
          <ul>
            {[t.step1, fmt(t.step2, { company }), "LinkedIn", t.step4].map((label, i) => {
              const at = [3, 4, 5, 6][i]!;
              return (
                <li
                  key={label}
                  className={cn(step > at && s.ok, step >= at - 2 && step <= at && s.busy)}
                >
                  {label}
                </li>
              );
            })}
          </ul>
          <p>{done ? t.check : t.reading}</p>
        </aside>
      </div>
    </Frame>
  );
}

// In the tour the window floats over the board; on the extension page it sits in the page.
function Frame({
  inline,
  onClose,
  children,
}: {
  inline: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  if (inline) return <>{children}</>;
  return (
    <div className={s.applyScrim} onClick={onClose}>
      {children}
    </div>
  );
}
