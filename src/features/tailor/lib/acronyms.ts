import PAIRS from "@/data/resume/acronyms.json";
import { findTerm } from "./keywords";

export const ACRONYMS: readonly (readonly [short: string, long: string])[] = Object.entries(PAIRS);

const BY_FORM = new Map<string, readonly [string, string]>(
  ACRONYMS.flatMap((pair) => [
    [pair[0].toLowerCase(), pair],
    [pair[1].toLowerCase(), pair],
  ]),
);

export type OtherForm = {
  asked: string;
  written: string;
  both: string;
};

export function otherForm(term: string, resumeText: string): OtherForm | null {
  const pair = BY_FORM.get(term.trim().toLowerCase());
  if (!pair) return null;
  const [short, long] = pair;
  const asked = term.trim();
  if (findTerm(resumeText, asked).found) return null;
  const written = asked.toLowerCase() === short.toLowerCase() ? long : short;
  if (!findTerm(resumeText, written).found) return null;
  return { asked, written, both: `${long} (${short})` };
}
