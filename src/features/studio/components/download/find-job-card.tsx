"use client";

import { Search, Target } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/components/site/routes";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMessages } from "@/i18n/client";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";

// After a resume that isn't made for one job yet: find that job.
export function FindAJobCard() {
  const setStep = useStudioStore((s) => s.setStep);
  const t = useMessages("studioDownload").next;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{t.title}</CardTitle>
        <CardDescription>{t.description}</CardDescription>
      </CardHeader>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setStep("tailor")}>
          <Target aria-hidden />
          {t.tailor}
        </Button>
        <Link href={ROUTES.dashboardJobs} className={buttonClasses({ variant: "ghost" })}>
          <Search aria-hidden />
          {t.jobs}
        </Link>
      </div>
    </Card>
  );
}
