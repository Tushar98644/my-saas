"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import s from "./tailor.module.css";

export type ResultSectionProps = {
  id?: string;
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
};

// One closed row: its name, a few quiet words, and everything else once it's opened.
export function ResultSection({ id, title, meta, children }: ResultSectionProps) {
  return (
    <details id={id} className={s.fold}>
      <summary>
        <h2>{title}</h2>
        {meta ? <span>{meta}</span> : null}
        <ChevronDown aria-hidden />
      </summary>
      <div className={s.foldIn}>{children}</div>
    </details>
  );
}
