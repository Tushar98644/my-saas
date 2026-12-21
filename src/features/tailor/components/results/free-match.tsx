"use client";

import { useMemo, useState } from "react";
import { useTryProLabel } from "@/features/account/components/upgrade/pro-tools";
import { openFeaturePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { useMe } from "@/features/account/components/use-me";
import { countText } from "@/features/studio/components/count";
import { resetWhenIn } from "@/features/studio/components/usage";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import {
  matchCheckWithScore,
  type MatchRow,
  type MatchStatus,
} from "@/features/match-check/lib/check";
import { matchHeadline } from "@/features/match-check/lib/copy";
import type { JobFacts } from "@/features/match-check/lib/facts";
import type { Resume } from "@/features/resume/lib/schema";
import { COPY_LIST, CopyBox, Quiet, Ticked } from "../copy-panel";
import { FitCard, FitDetail, type FitState } from "./fit-card";
import { CARD_TITLE, NOTE_LIST, PADDED_CARD, RESULTS, RESULTS_MAIN } from "../panel";
import { ResultSection } from "./result-section";
import { ScoreCard } from "./score-card";

// `onSignIn`: for a signed-out visitor, who may already have an account (and its tailored versions).
// `job`: the post's own title and place, when it was read from a link.
export type FreeMatchProps = {
  source: Resume;
  jobText: string;
  job?: JobFacts;
  onSignIn?: () => void;
};

const STATE: Record<MatchStatus, FitState> = { shown: "on", listed: "listed", missing: "off" };

// With no tailored version to spend: the same look at the fit, from the post's own words, and what Otto would add.
export function FreeMatch({ source, jobText, job, onSignIn }: FreeMatchProps) {
  const words = useMessages("matchCheck");
  const format = useFormat();
  const title = job?.title;
  const location = job?.location;
  const { check, score } = useMemo(
    () => matchCheckWithScore(source, jobText, words.result.places, { title, location }),
    [source, jobText, words, title, location],
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = check.rows.find(({ id }) => id === openId) ?? null;
  // With both kinds named, the ring holds the must-haves; with one, all of it.
  const must = check.must.total > 0;
  const nice = !must && check.nice.total > 0;
  return (
    <div className={RESULTS}>
      <div className={RESULTS_MAIN}>
        {check.total === 0 ? (
          <section className={PADDED_CARD}>
            <h2 className={CARD_TITLE}>{matchHeadline(check, words, format)}</h2>
            <p className="mt-1 text-[14px] leading-[21px] text-(--ink-2)">
              {words.result.noneBody}
            </p>
          </section>
        ) : (
          <FitCard
            kind={must ? "must" : nice ? "nice" : "skills"}
            items={check.rows.map((row) => ({
              id: row.id,
              name: row.term,
              state: STATE[row.status],
              extra: (must && row.importance !== "must") || (nice && row.importance !== "nice"),
            }))}
            openId={openId}
            onPick={(id) => setOpenId(openId === id ? null : id)}
          >
            {opened ? <Where row={opened} hint={words.result.missingHint} /> : null}
          </FitCard>
        )}
        {score ? <ScoreCard score={score} /> : null}
        {check.asks.length > 0 ? (
          <ResultSection title={words.result.asks.title} meta={format.number(check.asks.length)}>
            <ul className={NOTE_LIST}>
              {check.asks.map((ask) => (
                <li key={ask}>
                  <q>{ask}</q>
                </li>
              ))}
            </ul>
          </ResultSection>
        ) : null}
      </div>
      <Offer onSignIn={onSignIn} />
    </div>
  );
}

// Where the resume names the skill; a missing one, or one only in a list, gets the way to show it.
function Where({ row, hint }: { row: MatchRow; hint: string }) {
  return (
    <FitDetail>
      {row.where ? (
        <>
          <q>{row.where.text}</q>
          <p>{row.where.place}</p>
        </>
      ) : null}
      {row.status === "shown" ? null : <p>{hint}</p>}
    </FitDetail>
  );
}

// What Otto would change, and why he hasn't: the month's free tailored versions are used, or there's no account yet.
function Offer({ onSignIn }: { onSignIn?: () => void }) {
  const { copy, free: t } = useMessages("studioTailor");
  const { usage: usageWords } = useMessages("studio");
  const format = useFormat();
  const { me } = useMe();
  const tryPro = useTryProLabel();
  const usage = me?.usage?.tailor;
  const when = resetWhenIn(usageWords, format, me?.period);
  const limit = usage?.limit || PLANS.free.limits.tailor;
  return (
    <CopyBox title={t.title}>
      <ul className={COPY_LIST}>
        {[copy.bestFirst, copy.summary, t.missing].map((item) => (
          <Ticked key={item}>
            <span className="min-w-0 flex-1">{item}</span>
          </Ticked>
        ))}
      </ul>
      {onSignIn ? (
        <>
          <Button size="lg" onClick={onSignIn} className="w-full">
            {t.signIn}
          </Button>
          <Quiet>{countText(format, t.account, limit)}</Quiet>
        </>
      ) : (
        <>
          <Button size="lg" onClick={() => openFeaturePrompt("tailor")} className="w-full">
            {tryPro}
          </Button>
          <Quiet>
            {countText(format, t.used, limit)}
            {when ? ` ${fmt(usageWords.reset, { when })}` : null}
          </Quiet>
        </>
      )}
    </CopyBox>
  );
}
