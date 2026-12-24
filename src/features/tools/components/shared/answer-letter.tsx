"use client";

import { useState } from "react";
import { SiteButton } from "@/components/site/button";
import { cn } from "@/lib/utils";

export type Copying = { done: boolean; failed: boolean; copy: () => void };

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

export function CopyButton({
  copying: { done, copy },
  words,
  variant = "ghost",
}: {
  copying: Copying;
  words: { copy: string; copied: string };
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
