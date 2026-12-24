import WORDS from "@/data/job-titles/everyday.json";
import { GENERIC_WORDS, titleKey } from "./title";

// "jobs" count anywhere in a title; what a job is "about" only at the end or before a common word.

type Word = { code: string; about: boolean };
const READ = new Map<string, Word>();
let longest = 1;
for (const { code, jobs = "", about = "" } of WORDS as {
  code: string;
  jobs?: string;
  about?: string;
}[])
  for (const [list, isAbout] of [
    [jobs, false],
    [about, true],
  ] as const)
    for (const phrase of list.split(", ").filter(Boolean)) {
      const key = titleKey(phrase);
      if (!READ.has(key)) READ.set(key, { code, about: isAbout });
      longest = Math.max(longest, key.split(" ").length);
    }

const TAILS = new Set(
  (
    "associate assistant aide attendant technician technologist tech specialist worker helper operator representative agent clerk team member crew staff person " +
    "personnel professional lead leader supervisor manager director coordinator trainee apprentice shift day night evening weekend level support service department officer " +
    "generalist expert practitioner extern externship resident residency program handler colleague hand senior junior i ii iii iv a b c 1 2 3 1st 2nd 3rd first second third prn seasonal temporary hourly and or"
  ).split(" "),
);

const COMMON = new Set([
  ...TAILS,
  ...GENERIC_WORDS,
  "of",
  "the",
  "in",
  "new",
  "part",
  "full",
  "time",
]);

export function everydayOccupation(parts: readonly (readonly string[])[]): string | null {
  let common = true;
  for (const words of parts) {
    let about: string | null = null;
    for (let end = words.length; end > 0; end--)
      for (let start = Math.max(0, end - longest); start < end; start++) {
        const word = READ.get(words.slice(start, end).join(" "));
        if (!word) continue;
        if (!word.about) return word.code;
        if (common && words.slice(end).every((rest) => TAILS.has(rest))) about ??= word.code;
      }
    if (about) return about;
    common &&= words.every((word) => COMMON.has(word));
  }
  return null;
}
