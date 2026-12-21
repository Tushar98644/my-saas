const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// The English object with each translated string put in its place; keys a translation leaves out keep their English value.
export function withWords<T>(english: T, words: unknown): T {
  if (typeof english === "string") return (typeof words === "string" ? words : english) as T;
  if (Array.isArray(english)) {
    const list = Array.isArray(words) ? words : [];
    return english.map((item, index) => withWords(item, list[index])) as T;
  }
  if (isRecord(english)) {
    const given = isRecord(words) ? words : {};
    return Object.fromEntries(
      Object.entries(english).map(([key, value]) => [
        key,
        key in given ? withWords(value, given[key]) : value,
      ]),
    ) as T;
  }
  return english;
}

// Fills {name} and {name:argument} in every text of a data file; one without a value stays as written.
export function fillWords<T>(
  words: T,
  values: Readonly<Record<string, string | ((argument: string) => string)>>,
): T {
  if (typeof words === "string") {
    return words.replace(/\{(\w+)(?::([^}]+))?\}/g, (whole, name: string, argument = "") => {
      const value = values[name] ?? whole;
      return typeof value === "string" ? value : value(argument);
    }) as T;
  }
  if (Array.isArray(words)) return words.map((item) => fillWords(item, values)) as T;
  if (!isRecord(words)) return words;
  return Object.fromEntries(
    Object.entries(words).map(([key, value]) => [key, fillWords(value, values)]),
  ) as T;
}
