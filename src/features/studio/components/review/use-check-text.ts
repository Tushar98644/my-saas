"use client";

import { useCallback } from "react";
import { useLocale, useMessages } from "@/i18n/client";
import { localizeCheck } from "@/features/resume/lib/checks/text";
import type { RecruiterCheck } from "@/features/resume/lib/checks/types";

export function useCheckText(): (check: RecruiterCheck) => RecruiterCheck {
  const t = useMessages("fileChecks");
  const locale = useLocale();
  return useCallback((check) => localizeCheck(check, t, locale), [t, locale]);
}
