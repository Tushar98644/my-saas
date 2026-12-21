"use client";

import { create } from "zustand";

export type ReadBy = "ai" | "rules" | "rules_past_allowance" | "rules_read_well";

type ReadByRules = Exclude<ReadBy, "ai">;

// How each upload of this visit was read, by resume. One that isn't here was read by the AI.
const useNotes = create<Record<string, ReadByRules | undefined>>(() => ({}));
let rereadable: { resumeId: string; file: File } | null = null;

export function readBy(resumeId: string): ReadBy {
  return useNotes.getState()[resumeId] ?? "ai";
}

export function noteReadByRules(resumeId: string, limited = false): void {
  if (readBy(resumeId) !== "ai" && !limited) return;
  useNotes.setState({ [resumeId]: limited ? "rules_past_allowance" : "rules" });
}

export function noteReadWell(resumeId: string, file: File): void {
  rereadable = { resumeId, file };
  if (readBy(resumeId) === "rules_past_allowance") return;
  useNotes.setState({ [resumeId]: "rules_read_well" });
}

export function noteReadByAI(resumeId: string): void {
  if (rereadable?.resumeId === resumeId) rereadable = null;
  useNotes.setState({ [resumeId]: undefined });
}

export function rereadableFile(resumeId: string): File | null {
  return rereadable?.resumeId === resumeId ? rereadable.file : null;
}

export function useReadByRules(resumeId: string | null): ReadBy {
  return useNotes((notes) => (resumeId && notes[resumeId]) || "ai");
}
