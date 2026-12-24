"use client";

import { useMemo } from "react";
import { create } from "zustand";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import type { CopyRef, OlderCopy } from "./api-types";

const useOlder = create<{ copies: readonly OlderCopy[] }>(() => ({ copies: [] }));

export const setOlderCopies = (copies: readonly OlderCopy[]) => useOlder.setState({ copies });

const notHeld = (copies: readonly OlderCopy[], held: Readonly<Record<string, Resume>>) =>
  copies.filter(({ id }) => !Object.hasOwn(held, id));

export const olderCopies = () =>
  notHeld(useOlder.getState().copies, useStudioStore.getState().resumes);

export function useOlderCopies(): readonly OlderCopy[] {
  const { copies } = useOlder();
  const held = useStudioStore((state) => state.resumes);
  return useMemo(() => notHeld(copies, held), [copies, held]);
}

export function useWithOlder(resumes: readonly Resume[]): readonly CopyRef[] {
  const older = useOlderCopies();
  return useMemo(() => (older.length > 0 ? [...resumes, ...older] : resumes), [resumes, older]);
}
