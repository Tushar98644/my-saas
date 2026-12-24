"use client";

import { useMessagesOr } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import englishJobForm from "@/data/texts/en/job-form.json";

export type JobFormCopy = Messages["jobForm"];

export function useJobFormCopy(): JobFormCopy {
  return useMessagesOr("jobForm", englishJobForm);
}
