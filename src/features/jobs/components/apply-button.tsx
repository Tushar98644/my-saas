"use client";

import { openUpgradePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { Button, buttonClasses } from "@/components/ui/button";
import { ProMark } from "@/components/ui/pro-mark";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { MatchedJob } from "@/features/jobs/lib/types";

// The way to the employer's own page: a link on Pro, the Pro dialog on Free (its jobs come without their link).
export function ApplyButton({
  job,
  free,
  onOpen,
  className,
}: {
  job: MatchedJob;
  free: boolean;
  onOpen?: (job: MatchedJob) => void;
  className?: string;
}) {
  const { cards, card } = useMessages("jobs");
  if (job.url)
    return (
      <a
        href={job.url}
        target="_blank"
        rel="noopener"
        onClick={() => onOpen?.(job)}
        onAuxClick={(event) => {
          if (event.button === 1) onOpen?.(job);
        }}
        className={buttonClasses({ variant: "secondary", size: "sm", className })}
      >
        {cards.apply}
        <span className="sr-only">{fmt(card.opensPosting, { company: job.company })}</span>
      </a>
    );
  if (!free) return null;
  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      onClick={() => openUpgradePrompt("jobs")}
    >
      {cards.apply}
      <ProMark />
    </Button>
  );
}
