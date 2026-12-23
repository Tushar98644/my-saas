import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import type { CopyRef, OlderCopy } from "@/features/resume/lib/sync/api-types";

export const LIBRARY_FILTERS = ["all", "import", "tailored", "sample", "scratch"] as const;
export type LibraryFilter = (typeof LIBRARY_FILTERS)[number];

export const LIBRARY_SORTS = ["edited", "name"] as const;
export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export function cardId(resumeId: string): string {
  return `resume-${resumeId}`;
}

export type LibraryQuery = { query: string; filter: LibraryFilter; sort: LibrarySort };

export function filterCounts(resumes: readonly Resume[]): Record<LibraryFilter, number> {
  const counts: Record<LibraryFilter, number> = {
    all: 0,
    import: 0,
    tailored: 0,
    sample: 0,
    scratch: 0,
  };
  for (const resume of resumes) {
    counts.all += 1;
    counts[resume.source] += 1;
  }
  return counts;
}

// Below this many resumes, search and sort only take up room.
const SEARCH_FROM = 5;

type ToolbarParts = { filters: boolean; search: boolean };

// A control in use stays, so a search or filter never narrows the list out of sight.
export function toolbarParts(
  counts: Record<LibraryFilter, number>,
  { query, filter, sort }: LibraryQuery,
): ToolbarParts {
  const sources = LIBRARY_FILTERS.filter((item) => item !== "all" && counts[item] > 0).length;
  return {
    filters: sources >= 2 || filter !== "all",
    search: counts.all >= SEARCH_FROM || query !== "" || sort !== "edited",
  };
}

function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

function searchable(resume: Resume | CopyRef): string {
  return fold(
    [
      resume.title,
      resume.tailor?.jobTitle ?? "",
      resume.tailor?.company ?? "",
      ...("basics" in resume
        ? [resume.basics.name, ...resume.experience.map((job) => job.company)]
        : []),
    ].join(" \n "),
  );
}

function matchesQuery(resume: Resume | CopyRef, query: string): boolean {
  const terms = fold(query).split(" ").filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = searchable(resume);
  return terms.every((term) => haystack.includes(term));
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

function sortResumes<T extends CopyRef>(resumes: readonly T[], sort: LibrarySort): T[] {
  const indexed = resumes.map((resume, index) => ({ resume, index }));
  indexed.sort((a, b) => {
    const primary =
      sort === "name"
        ? collator.compare(resumeTitle(a.resume), resumeTitle(b.resume))
        : b.resume.updatedAt - a.resume.updatedAt;
    return primary || a.index - b.index;
  });
  return indexed.map(({ resume }) => resume);
}

export function libraryView(
  resumes: readonly Resume[],
  { query, filter, sort }: LibraryQuery,
): Resume[] {
  const shown = resumes.filter(
    (resume) => (filter === "all" || resume.source === filter) && matchesQuery(resume, query),
  );
  return sortResumes(shown, sort);
}

export function olderView(
  copies: readonly OlderCopy[],
  { query, filter, sort }: LibraryQuery,
): OlderCopy[] {
  if (filter !== "all" && filter !== "tailored") return [];
  return sortResumes(
    copies.filter((copy) => matchesQuery(copy, query)),
    sort,
  );
}
