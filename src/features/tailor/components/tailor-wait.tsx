"use client";

import { useEffect, useState } from "react";
import { OttoWorking } from "@/components/mascot/otto-working";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { nextStageIn, tailorStage } from "./stages";

// With no start yet, Otto is still reading the job that was handed over.
export type TailorWaitProps = { startedAt: number | null; onCancel: () => void };

export function TailorWait({ startedAt, onCancel }: TailorWaitProps) {
  const [now, setNow] = useState(() => Date.now());
  const spent = startedAt === null ? null : now - startedAt;
  const wait = spent === null ? null : nextStageIn(spent);
  const t = useMessages("studioTailor");
  useEffect(() => {
    if (wait === null) return;
    const timer = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(timer);
  }, [wait]);

  return (
    <div className="flex min-h-33 flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[18px] bg-(--paint-blue-soft) px-6 py-4.5">
      <OttoWorking
        task={spent === null ? "job" : "tailor"}
        message={spent === null ? undefined : t.stages[tailorStage(spent)]}
        delayMs={0}
      />
      {spent === null ? null : (
        <Button variant="secondary" onClick={onCancel}>
          {t.cancel}
        </Button>
      )}
    </div>
  );
}
