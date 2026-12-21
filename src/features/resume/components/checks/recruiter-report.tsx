"use client";

import { useState, type ReactNode } from "react";
import { countText } from "@/features/studio/components/count";
import { ChecksList } from "@/features/studio/components/review/checks-list";
import { ReadTextPanel } from "@/features/studio/components/review/read-text-panel";
import { useMediaQuery } from "@/features/studio/components/use-media-query";
import { StatusPill } from "@/components/ui/status";
import { Tab, TabList, TabPanel, Tabs } from "@/components/ui/tabs";
import { useFormat, useMessages } from "@/i18n/client";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";

const SIDE_BY_SIDE = "(min-width: 64rem)";

export type RecruiterReportViewProps = {
  report: RecruiterReport;
  // Above the file checks, such as the studio's checks on the words.
  lead?: ReactNode;
  // Set to steer the narrow layout's tabs from outside.
  tab?: string;
  onTabChange?: (tab: string) => void;
};

// The file checks beside the text software reads on wide screens, as two tabs on narrow ones.
export function RecruiterReportView({ report, lead, tab, onTabChange }: RecruiterReportViewProps) {
  const studio = useMessages("studio");
  const t = studio.review;
  const sideBySide = useMediaQuery(SIDE_BY_SIDE);
  const [ownTab, setOwnTab] = useState("checks");

  if (sideBySide) {
    return (
      <div className="grid grid-cols-2 items-start gap-6">
        <div className="flex flex-col gap-8">
          {lead}
          <ChecksList checks={report.checks} title={t.softwareChecks} />
        </div>
        <div className="sticky top-20">
          <ReadTextPanel report={report} />
        </div>
      </div>
    );
  }

  return (
    <Tabs value={tab ?? ownTab} onValueChange={onTabChange ?? setOwnTab}>
      <TabList aria-label={studio.steps.review}>
        <Tab value="checks">{t.checksTab}</Tab>
        <Tab value="text" data-tour="studio-read-text-tab">
          {t.textTab}
        </Tab>
      </TabList>
      <TabPanel value="checks" className="flex flex-col gap-8">
        {lead}
        <ChecksList checks={report.checks} title={t.softwareChecks} />
      </TabPanel>
      <TabPanel value="text">
        <ReadTextPanel report={report} hideHeading />
      </TabPanel>
    </Tabs>
  );
}

export type ReportCountsProps = {
  counts: RecruiterReport["counts"];
  // Lines to fix in the words, which only the studio checks.
  words?: number;
};

// One pill per kind of result, never a single score.
export function ReportCounts({ counts, words = 0 }: ReportCountsProps) {
  const t = useMessages("studio").review;
  const format = useFormat();
  const { fail, warn, pass } = counts;
  return (
    <ul aria-label={t.results} className="flex flex-wrap gap-2">
      {words > 0 ? (
        <li>
          <StatusPill status="warn">{countText(format, t.inWords, words)}</StatusPill>
        </li>
      ) : null}
      {fail > 0 ? (
        <li>
          <StatusPill status="fail">{countText(format, t.problems, fail)}</StatusPill>
        </li>
      ) : null}
      {warn > 0 ? (
        <li>
          <StatusPill status="warn">{countText(format, t.warnings, warn)}</StatusPill>
        </li>
      ) : null}
      {pass > 0 ? (
        <li>
          <StatusPill status="pass">{countText(format, t.filePassed, pass)}</StatusPill>
        </li>
      ) : null}
    </ul>
  );
}
