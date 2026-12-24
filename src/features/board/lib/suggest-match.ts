// Shared by the API and the browser, so no imports.

export type SuggestKind = "role" | "company" | "city" | "country" | "remote";
export type Entry = {
  kind: SuggestKind;
  label: string;
  weight: number;
  popular: boolean;
};

export type Key<E extends Entry = Entry> = {
  text: string;
  entry: E;
  first: boolean;
  exact: boolean;
};

export type SuggestItem = {
  kind: SuggestKind;
  label: string;
  value: string;
  count: number;
  pay?: { median: number; currency: string; n: number };
};
export const SUGGEST_MAX = 8;
export const TRIED = 16;

const FIRST_TIMES = 3;

export type Candidate<E extends Entry = Entry> = { entry: E; whole: boolean; score: number };

export const byText = (a: Key, b: Key) => (a.text < b.text ? -1 : a.text > b.text ? 1 : 0);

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

export const inOrder = (offers: Offer[]): SuggestItem[] =>
  offers
    .sort(
      (a, b) =>
        Number(b.whole) - Number(a.whole) || b.item.count * b.boost - a.item.count * a.boost,
    )
    .map(({ item }) => item);

export type CountedEntry = Entry & { count: number; pay?: SuggestItem["pay"] };
type Packed = [
  kind: SuggestKind,
  label: string,
  weight: number,
  popular: 0 | 1,
  count: number,
  pay: SuggestItem["pay"] | 0,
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
