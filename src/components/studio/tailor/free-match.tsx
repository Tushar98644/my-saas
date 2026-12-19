"use client";

import { useMemo } from "react";
import { useTryProLabel } from "@/components/account/pro-tools";
import { openFeaturePrompt } from "@/components/account/upgrade-prompt";
import { MatchResult } from "@/components/match-check/match-result";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { matchCheckWithScore } from "@/lib/match-check/check";
import type { JobFacts } from "@/lib/match-check/facts";
import type { Resume } from "@/lib/resume/schema";

// `onSignIn`: for a signed-out visitor, who may already have an account (and its tailored versions).
// `job`: the post's own title and place, when it was read from a link.
export type FreeMatchProps = {
  source: Resume;
  jobText: string;
  job?: JobFacts;
  onSignIn?: () => void;
};

export function FreeMatch({ source, jobText, job, onSignIn }: FreeMatchProps) {
  const words = useMessages("matchCheck");
  const format = useFormat();
  const title = job?.title;
  const location = job?.location;
  const { check, score } = useMemo(
    () => matchCheckWithScore(source, jobText, words.result.places, { title, location }),
    [source, jobText, words, title, location],
  );
  const tryPro = useTryProLabel();
  const t = useMessages("studioTailor").free;
  return (
    <MatchResult
      check={check}
      score={score}
      t={words}
      format={format}
      footer={
        <div className="flex flex-col gap-3 rounded-2xl bg-surface-muted p-4 sm:p-6">
          <p className="text-base/6 font-semibold text-ink">{t.title}</p>
          <p className="max-w-prose text-sm/6 text-muted">{t.note}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button onClick={() => openFeaturePrompt("tailor")}>{tryPro}</Button>
            {onSignIn ? (
              <p className="text-sm text-muted">
                {t.already}{" "}
                <Button variant="link" onClick={onSignIn}>
                  {t.signIn}
                </Button>
              </p>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
