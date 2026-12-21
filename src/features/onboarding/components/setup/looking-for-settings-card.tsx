"use client";

import { useId, useMemo, useState } from "react";
import { errorMessage } from "@/features/account/components/errors";
import { LookingForCard } from "@/features/jobs/components/looking-for-card";
import { defaultResumeId } from "@/features/jobs/components/view";
import {
  saveLookingForChoice,
  useWorkProfile,
} from "@/features/eligibility/components/use-work-profile";
import { SECTION_SCROLL } from "@/features/account/components/settings/sections";
import { useNow } from "@/features/studio/components/use-now";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useMessages } from "@/i18n/client";
import { lookingForOf } from "@/features/jobs/lib/feed/looking-for";
import { matchProfileOf } from "@/features/jobs/lib/feed/profile";
import type { LookingForChoice, MatchProfile } from "@/features/jobs/lib/feed/types";
import { ownResumes } from "@/features/onboarding/lib/checklist";
import { useResumeList } from "@/features/resume/lib/store/resume-store";
import { DAY_MS } from "@/lib/time";
import { ACCOUNT_SECTIONS } from "./links";

const NO_MATCH: MatchProfile = { skills: [], titles: [], years: null };

export function LookingForSettingsCard() {
  const account = useMessages("account");
  const words = account.lookingFor;
  const work = useWorkProfile();
  const titleId = useId();
  const resumes = useResumeList();
  const own = useMemo(() => ownResumes(resumes), [resumes]);
  const base = useMemo(
    () => own.find((resume) => resume.id === defaultResumeId(own)) ?? null,
    [own],
  );
  const now = useNow();
  const day = now === 0 ? 0 : Math.floor(now / DAY_MS);
  const match = useMemo(
    () => (base && day > 0 ? matchProfileOf(base, day * DAY_MS) : NO_MATCH),
    [base, day],
  );
  const [saving, setSaving] = useState(false);
  if (work.status === "unknown" || work.status === "signed_out") return null;

  async function change(userId: string, next: LookingForChoice) {
    setSaving(true);
    try {
      await saveLookingForChoice(userId, next);
    } catch (error) {
      toast({ title: account.saveFailed, description: errorMessage(error), variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      id={ACCOUNT_SECTIONS.lookingFor}
      aria-labelledby={titleId}
      role="region"
      className={SECTION_SCROLL}
    >
      <CardHeader>
        <CardTitle as="h3" id={titleId}>
          {words.title}
        </CardTitle>
        <CardDescription>{words.intro}</CardDescription>
      </CardHeader>
      {work.status === "loading" ? (
        <Skeleton className="h-11 w-full" />
      ) : work.status === "error" ? (
        <Alert
          variant="error"
          title={words.loadFailed}
          action={
            <Button variant="secondary" onClick={work.retry}>
              {account.tryAgain}
            </Button>
          }
        >
          {account.checkConnection}
        </Alert>
      ) : (
        <LookingForCard
          tone="plain"
          value={lookingForOf(match, work.profile, work.lookingFor)}
          occupation={null}
          choice={work.lookingFor}
          country={work.profile.country}
          saving={saving}
          onChange={(next) => void change(work.userId, next)}
          note={base ? words.change : words.pick}
        />
      )}
    </Card>
  );
}
