"use client";

import { useMemo } from "react";
import { create } from "zustand";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import type { CopyRef, OlderCopy } from "./api-types";

// The account's tailored copies this browser only knows by name (OlderCopy), as the last list read left them.
const useOlder = create<{ copies: readonly OlderCopy[] }>(() => ({ copies: [] }));

export const setOlderCopies = (copies: readonly OlderCopy[]) => useOlder.setState({ copies });

// Never one the browser holds: a list from before it came here would show it twice.
const notHeld = (copies: readonly OlderCopy[], held: Readonly<Record<string, Resume>>) =>
  copies.filter(({ id }) => !Object.hasOwn(held, id));

export const olderCopies = () =>
  notHeld(useOlder.getState().copies, useStudioStore.getState().resumes);

export function useOlderCopies(): readonly OlderCopy[] {
  const { copies } = useOlder();
  const held = useStudioStore((state) => state.resumes);
  return useMemo(() => notHeld(copies, held), [copies, held]);
}

// The resumes with the older copies after them, for a list that only names a copy or matches it to a job.
export function useWithOlder(resumes: readonly Resume[]): readonly CopyRef[] {
  const older = useOlderCopies();
  return useMemo(() => (older.length > 0 ? [...resumes, ...older] : resumes), [resumes, older]);
}
