import { WORK_REGIONS, type WorkProfile } from "@/features/eligibility/lib/profile";
import type { LookingForChoice } from "@/features/jobs/lib/feed/types";
import type { Resume } from "@/features/resume/lib/schema";
import { onlyGuessedRights } from "./hints";
import type { SetupGuess } from "./types";

export type { WeakLineTarget } from "./weak-line";

// The first-run steps, in order: a resume, what you want, the extension, then your matches.
export type SetupItemId = "resume" | "looking_for" | "extension" | "matches";

// The home region Otto set to Yes on its own doesn't count until the person confirms it.
export function workRightsSet(profile: WorkProfile, guess: SetupGuess | null = null): boolean {
  return (
    profile.country !== "" &&
    WORK_REGIONS.some((region) => profile.rights[region] !== null) &&
    !onlyGuessedRights(guess, profile)
  );
}

export function lookingForSet(choice: LookingForChoice): boolean {
  return choice.role !== null || choice.level !== null || choice.place !== null;
}

export function ownResumes(resumes: readonly Resume[]): Resume[] {
  const byId = new Map(resumes.map((resume) => [resume.id, resume]));
  const fromSample = (resume: Resume) =>
    resume.tailor !== null && byId.get(resume.tailor.baseResumeId)?.source === "sample";
  return resumes
    .filter((resume) => resume.source !== "sample" && !fromSample(resume))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

// An upload, never a resume typed from scratch, whose half-typed title would be a poor guess.
export function newestUpload(own: readonly Resume[]): Resume | null {
  return own.find((resume) => resume.source === "import" && resume.tailor === null) ?? null;
}

export type DefaultsDue = { defaultsAt: number | null; lookingForAt: number | null };

export function defaultsDue(due: DefaultsDue, own: readonly Resume[]): boolean {
  return due.defaultsAt === null || (due.lookingForAt === null && newestUpload(own) !== null);
}

export type SetupFacts = {
  ownResumes: number;
  work: { lookingFor: LookingForChoice } | null;
  // Null when the connection couldn't be read: the step is left out instead of guessed.
  extension: boolean | null;
  matchesSeen: boolean;
};

export type SetupItem = { id: SetupItemId; done: boolean };

export function setupItems(facts: SetupFacts): SetupItem[] {
  const items: SetupItem[] = [{ id: "resume", done: facts.ownResumes > 0 }];
  if (facts.work) items.push({ id: "looking_for", done: lookingForSet(facts.work.lookingFor) });
  if (facts.extension !== null) items.push({ id: "extension", done: facts.extension });
  items.push({ id: "matches", done: facts.matchesSeen });
  return items;
}

export function setupProgress(items: readonly SetupItem[]): { done: number; total: number } {
  return { done: items.filter((item) => item.done).length, total: items.length };
}

export function checklistShows(items: readonly SetupItem[], hiddenAt: number | null): boolean {
  return hiddenAt === null && items.some((item) => !item.done);
}

export function jobsWorkPromptShows({
  pro,
  locked,
  profile,
  guess = null,
}: {
  pro: boolean;
  locked: boolean;
  profile: WorkProfile | null;
  guess?: SetupGuess | null;
}): boolean {
  return pro && !locked && profile !== null && !workRightsSet(profile, guess);
}
