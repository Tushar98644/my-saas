"use client";

import { useEffect, useRef, useState } from "react";
import type { Messages } from "@/i18n/messages";
import { WORK_LINK } from "@/features/tools/components/shared/workbench";
import { cn } from "@/lib/utils";
import type { BoardJob } from "../data/types";
import { ApplyWindow } from "../tour/apply-window";

// A made-up company, so the page never suggests a partnership.
const SAMPLE_JOB: BoardJob = {
  id: "sample",
  title: "Product Designer",
  company: "Fieldwork",
  companySlug: null,
  logo: null,
  place: "Lisbon, Portugal",
  country: "PT",
  workplace: "hybrid",
  level: "mid",
  type: "full_time",
  pay: null,
  postedAt: new Date(0).toISOString(),
  skills: ["Figma", "Prototyping", "User research"],
  isNew: false,
  visa: false,
};

// Otto filling in a company's form once it comes into view, and a way to see it again.
export function ExtensionDemo({
  sample,
  again,
}: {
  sample: Messages["board"]["sample"];
  again: string;
}) {
  // 0 until it has come into view.
  const [round, setRound] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry || entry.intersectionRatio < 0.4) return;
        seen.disconnect();
        setRound((r) => r || 1);
      },
      { threshold: 0.4 },
    );
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={box} className="@container wide:col-start-2 wide:row-span-2 wide:row-start-1">
      <ApplyWindow key={round || 1} t={sample} job={SAMPLE_JOB} play={round > 0} inline />
      <button
        type="button"
        className={cn(WORK_LINK, "mt-3 ml-auto block min-h-6 cursor-pointer text-sm")}
        onClick={() => setRound((r) => r + 1)}
      >
        {again}
      </button>
    </div>
  );
}
