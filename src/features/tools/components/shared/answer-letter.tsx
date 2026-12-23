"use client";

import { useState } from "react";
import { SiteButton } from "@/components/site/button";
import { cn } from "@/lib/utils";

// A letter or an email as the answer: its subject between hairlines, then its text on the sheet itself.
export function AnswerLetter({
  subject,
  subjectLabel,
  body,
}: {
  subject: string;
  subjectLabel: string;
  body: string;
}) {
  return (
    <>
      <p className="border-y border-border py-3 text-[15px]/6 text-muted">
        {subjectLabel}: <span className="font-medium text-ink">{subject}</span>
      </p>
      <p className="text-[16px]/[1.65] break-words whitespace-pre-line text-ink">{body}</p>
    </>
  );
}

export type Copying = { done: boolean; failed: boolean; copy: () => void };

// Copies `text`; what it says goes back to the start once `text` changes. Show a <WorkError> at the top of the answer
// while it `failed`: the browser didn't allow it.
export function useCopy(text: string): Copying {
  const [last, setLast] = useState<{ text: string; done: boolean } | null>(null);
  const now = last?.text === text ? last : null;
  return {
    done: now?.done === true,
    failed: now?.done === false,
    copy: () => {
      navigator.clipboard.writeText(text).then(
        () => setLast({ text, done: true }),
        () => setLast({ text, done: false }),
      );
    },
  };
}

// Goes in <Answer actions>. As wide with either word, so the title row stays still.
export function CopyButton({
  copying: { done, copy },
  words,
  variant = "ghost",
}: {
  copying: Copying;
  words: { copy: string; copied: string };
  // primary where the form beside it has no main button of its own.
  variant?: "primary" | "ghost";
}) {
  return (
    <>
      <SiteButton size="sm" variant={variant} onClick={copy}>
        <span className="grid *:[grid-area:1/1]">
          <span className={cn(done && "invisible")}>{words.copy}</span>
          <span className={cn(!done && "invisible")}>{words.copied}</span>
        </span>
      </SiteButton>
      <span role="status" className="sr-only">
        {done ? words.copied : null}
      </span>
    </>
  );
}
