// Finding what a search box offers for the letters typed: shared by the API (suggest.ts) and the browser, which holds
// the most common names itself (READY's suggest.json, src/features/board/components/search/use-suggest.ts). No imports.

export type SuggestKind = "role" | "company" | "city" | "country" | "remote";
export type Entry = {
  kind: SuggestKind;
  label: string;
  // About how many jobs it has, for picking candidates; the counts shown are the search's own (suggest.ts).
  weight: number;
  // Offered before anything is typed.
  popular: boolean;
};

// One way to find an entry: text typed at its start matches. `first`: at the start of its name, not a later word.
export type Key<E extends Entry = Entry> = {
  text: string;
  entry: E;
  first: boolean;
  exact: boolean;
};

export type SuggestItem = {
  kind: SuggestKind;
  label: string;
  // Goes into `q` (field what) or `where` (field where) as it is.
  value: string;
  // How many jobs that search gives.
  count: number;
  // Roles: what its jobs typically pay a year, as the salaries page has it for the same words.
  pay?: { median: number; currency: string; n: number };
};
export const SUGGEST_MAX = 8;
// Candidates counted for one answer: some have jobs of their kind but none by that name.
export const TRIED = 16;

// A name's start counts for more than a later word of it.
const FIRST_TIMES = 3;

export type Candidate<E extends Entry = Entry> = { entry: E; whole: boolean; score: number };

export const byText = (a: Key, b: Key) => (a.text < b.text ? -1 : a.text > b.text ? 1 : 0);

// The entries the typed text (folded like the keys) starts a word of, best first: a whole name or short form, then
// by jobs. With nothing typed, the popular ones with the most jobs.
export function candidatesFor<E extends Entry>(
  keys: readonly Key<E>[],
  typed: string,
  limit: number,
): Candidate<E>[] {
  let low = 0;
  let high = keys.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (keys[mid]!.text < typed) low = mid + 1;
    else high = mid;
  }
  const best = new Map<E, Candidate<E>>();
  for (let at = low; at < keys.length; at++) {
    const { text, entry, first, exact } = keys[at]!;
    if (!text.startsWith(typed)) break;
    if (typed === "" ? !first || !entry.popular : exact && text !== typed) continue;
    const whole = first && text === typed;
    const score = entry.weight * (first ? FIRST_TIMES : 1);
    const known = best.get(entry);
    if (!known || (whole && !known.whole) || (whole === known.whole && score > known.score))
      best.set(entry, { entry, whole, score });
  }
  return [...best.values()].sort(better).slice(0, limit);
}

export const better = (a: Candidate, b: Candidate) =>
  Number(b.whole) - Number(a.whole) ||
  b.score - a.score ||
  a.entry.label.localeCompare(b.entry.label);

// The typed words' candidates; "nurses" finds nurse.
export function foundFor<E extends Entry>(
  keys: readonly Key<E>[],
  typed: string,
  plurals: boolean,
): Candidate<E>[] {
  const found = candidatesFor(keys, typed, TRIED);
  return found.length === 0 && plurals && /[^s]s$/.test(typed) && typed.length > 3
    ? candidatesFor(keys, typed.slice(0, -1), TRIED)
    : found;
}

export type Offer = { item: SuggestItem; whole: boolean; boost: number };

// Whole names first, then by jobs, a name's start ahead of a later word.
export const inOrder = (offers: Offer[]): SuggestItem[] =>
  offers
    .sort(
      (a, b) =>
        Number(b.whole) - Number(a.whole) || b.item.count * b.boost - a.item.count * a.boost,
    )
    .map(({ item }) => item);

// ---- The browser's own list: the names with the most jobs, with their counts.

export type CountedEntry = Entry & { count: number; pay?: SuggestItem["pay"] };
type Packed = [
  kind: SuggestKind,
  label: string,
  weight: number,
  popular: 0 | 1,
  count: number,
  pay: SuggestItem["pay"] | 0,
  // Each text it is found by, and for each 1 (first) + 2 (exact).
  texts: string[],
  flags: number[],
];
export type SuggestFile = { at: number; what: Packed[]; where: Packed[] };

export function packKeys(keys: readonly Key<CountedEntry>[]): Packed[] {
  const out = new Map<CountedEntry, Packed>();
  for (const { text, entry, first, exact } of keys) {
    let packed = out.get(entry);
    if (!packed) {
      const { kind, label, weight, popular, count, pay } = entry;
      packed = [kind, label, Math.round(weight), popular ? 1 : 0, count, pay ?? 0, [], []];
      out.set(entry, packed);
    }
    packed[6].push(text);
    packed[7].push((first ? 1 : 0) + (exact ? 2 : 0));
  }
  return [...out.values()];
}

export function unpackKeys(packed: readonly Packed[]): Key<CountedEntry>[] {
  return packed
    .flatMap(([kind, label, weight, popular, count, pay, texts, flags]) => {
      const entry: CountedEntry = {
        kind,
        label,
        weight,
        popular: popular === 1,
        count,
        ...(pay ? { pay } : {}),
      };
      return texts.map((text, at) => ({
        text,
        entry,
        first: (flags[at]! & 1) !== 0,
        exact: (flags[at]! & 2) !== 0,
      }));
    })
    .sort(byText);
}

export function countedSuggestions(
  keys: readonly Key<CountedEntry>[],
  typed: string,
  plurals: boolean,
): SuggestItem[] {
  return inOrder(
    foundFor(keys, typed, plurals)
      .filter(({ entry }) => entry.count > 0)
      .slice(0, SUGGEST_MAX)
      .map(({ entry, whole, score }) => ({
        item: {
          kind: entry.kind,
          label: entry.label,
          value: entry.label,
          count: entry.count,
          ...(entry.pay ? { pay: entry.pay } : {}),
        },
        whole,
        boost: score / entry.weight,
      })),
  );
}
