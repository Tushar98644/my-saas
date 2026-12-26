"use client";

import { Copy, PenLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { copyText } from "@/components/ui/copy-text";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useMessages } from "@/i18n/client";
import type { Format } from "@/i18n/intl";
import type { Resume } from "@/features/resume/lib/schema";
import type { Writing } from "@/features/letters/lib/schema";
import { formatDay, type ApplicationsMessages } from "@/features/dashboard/components/i18n";
import { HubCard } from "./hub-sections";

export type HubLetter = {
  key: string;
  text: string;
  at: number;
  onCopy: boolean;
};

function hubTally(
  letters: readonly HubLetter[],
  { hub }: ApplicationsMessages,
  format: Format,
): string {
  return letters.length ? format.plural(hub.tally.letter, letters.length) : "";
}

export function hubLetters(
  writings: readonly Writing[],
  copy: Resume | null,
  copyLetter: string,
): HubLetter[] {
  const letters: HubLetter[] = writings.map((writing) => ({
    key: writing.id,
    text: writing.text,
    at: writing.createdAt,
    onCopy: false,
  }));
  const same = (a: string, b: string) => a.trim() === b.trim();
  if (copy?.tailor && copyLetter && !writings.some((writing) => same(writing.text, copyLetter))) {
    letters.push({
      key: `copy:${copy.id}`,
      text: copyLetter,
      at: copy.tailor.createdAt,
      onCopy: true,
    });
  }
  return letters.sort((a, b) => b.at - a.at);
}

export function LettersCard({
  letters,
  now,
  pro,
  onWrite,
}: {
  letters: HubLetter[] | null;
  now: number;
  pro: boolean | null;
  onWrite: () => void;
}) {
  const t = useMessages("applications");
  const { hub } = t;
  const format = useFormat();
  const meta = letters?.length ? hubTally(letters, t, format) : undefined;
  const proBadge =
    pro === false ? (
      <Badge variant="ink" className="h-5 px-1.5">
        Pro
      </Badge>
    ) : null;
  return (
    <HubCard id="letters" title={hub.letters} meta={meta}>
      {letters === null ? (
        <Skeleton className="h-6 w-80 max-w-full" />
      ) : letters.length > 0 ? (
        <ul className="divide-y divide-border border-y border-border">
          {letters.map((letter) => (
            <li
              key={letter.key}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-4"
            >
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm/5 text-muted">
                  {letter.onCopy ? hub.onCopy : formatDay(format, letter.at, now || letter.at)}
                </p>
                <p className="mt-1 line-clamp-3 text-[15px]/6 whitespace-pre-line text-ink">
                  {letter.text}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => void copyText(letter.text, "cover letter")}
              >
                <Copy aria-hidden />
                {hub.copy}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p>{hub.noLetters}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onWrite}>
          <PenLine aria-hidden />
          {hub.writeLetter}
          {proBadge}
        </Button>
      </div>
    </HubCard>
  );
}
