"use client";

import type { ReactNode } from "react";
import { useMe } from "@/features/account/components/use-me";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PLANS, type PlanId, type UsagePeriod } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { countText } from "../count";
import { OttoWords } from "../step-head";
import { thisPeriodIn } from "../usage";
import { countItems, groupByPlace, type FixAllCounts } from "./fix-all";
import { FixAllRow } from "./fix-all-row";
import { FixMeter } from "./fix-meter";
import { problemMessage, type FixWords } from "./fix-text";
import { useFixWords } from "./fix-words";
import type { FixAll, FixAllStop } from "./use-fix-all";

export type FixAllDialogProps = { all: FixAll };

type Account = {
  limit: number;
  signedIn: boolean;
  period: UsagePeriod | null;
  plan: PlanId | null;
};

function ottoLine(
  words: FixWords,
  stop: FixAllStop | null,
  counts: FixAllCounts,
  account: Account,
): string {
  const { otto } = words.t;
  if (stop && stop.kind !== "user") {
    return problemMessage(
      words,
      stop,
      account.limit,
      account.signedIn,
      account.period,
      account.plan,
    );
  }
  if (counts.running > 0) return otto.allWorking;
  if (stop) return otto.allStopped;
  if (counts.questions > 0) return otto.allAsking;
  return counts.acceptable > 0 ? otto.allReview : otto.allDone;
}

function ottoTags({ t, format }: FixWords, counts: FixAllCounts): string[] {
  const tags: string[] = [];
  if (counts.running > 0) tags.push(fmt(t.all.done, { count: counts.finished }));
  if (counts.questions > 0) tags.push(countText(format, t.counts.questions, counts.questions));
  return tags;
}

export function FixAllDialog({ all }: FixAllDialogProps) {
  const { state } = all;
  const { me, user } = useMe();
  const counts = countItems(state.items);
  const working = counts.running > 0;
  const period = me?.period ?? null;
  const account: Account = {
    limit: me?.usage?.fix.limit ?? PLANS.free.limits.fix,
    signedIn: user !== null,
    period,
    plan: user?.plan ?? null,
  };
  const canResume = !working && counts.stopped > 0 && state.stop?.kind !== "limit";
  const words = useFixWords();
  const { format } = words;
  const t = words.t.all;

  let footer: ReactNode;
  if (counts.acceptable > 0) {
    footer = (
      <>
        <Button variant="ghost" onClick={working ? all.stop : all.close}>
          {working ? t.stop : t.close}
        </Button>
        <Button onClick={all.acceptAll}>
          {counts.acceptable > 1 ? fmt(t.acceptAll, { count: counts.acceptable }) : t.acceptOne}
        </Button>
      </>
    );
  } else if (working) {
    footer = (
      <Button variant="ghost" onClick={all.stop}>
        {t.stop}
      </Button>
    );
  } else {
    footer = <Button onClick={all.close}>{t.finish}</Button>;
  }

  return (
    <Dialog
      open={state.open}
      onOpenChange={(open) => {
        if (!open) all.close();
      }}
      title={countText(format, t.title, counts.total)}
      size="lg"
      art="line-checker"
      illustration={
        <>
          <OttoWords
            tags={ottoTags(words, counts)}
            message={ottoLine(words, state.stop, counts, account)}
          >
            {canResume ? (
              <Button variant="secondary" size="sm" onClick={all.fixRest}>
                {countText(format, t.fixRest, counts.stopped)}
              </Button>
            ) : null}
          </OttoWords>
          <FixMeter items={state.items} label={t.progress} />
        </>
      }
      footer={footer}
    >
      {state.open ? (
        <div aria-busy={working || undefined} className="flex flex-col gap-4">
          {state.capped > 0 ? (
            <Alert variant="info">
              {fmt(t.capped, {
                fixes: countText(format, t.fixesLeft, counts.taken),
                period: thisPeriodIn(words.usage, period),
                lines: countText(format, t.firstLines, counts.taken),
                rest: countText(format, t.restLines, state.capped),
              })}
            </Alert>
          ) : null}
          <div data-fix-list="" className="grid gap-6">
            {groupByPlace(state.items).map((group) => (
              <section key={group.items[0]?.bulletId}>
                {group.place ? (
                  <h3 className="mb-2.5 text-[14.5px] leading-[20px] font-semibold text-(--ink)">
                    {group.place}
                  </h3>
                ) : null}
                <ol role="list" className="grid gap-2.5">
                  {group.items.map((item) => (
                    <FixAllRow key={item.bulletId} item={item} actions={all} />
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
