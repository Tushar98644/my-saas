// Stands in for next/cache under vitest: keeps by name and arguments, as text, and counts.
const kept = new Map<string, string>();

export const dataCache = {
  found: [] as string[],
  empty: [] as string[],
  written: [] as string[],
  bytes: (name: string): number[] =>
    [...kept].flatMap(([key, text]) =>
      (JSON.parse(key) as string[])[0] === name ? [Buffer.byteLength(JSON.stringify(text))] : [],
    ),
  forget(): void {
    kept.clear();
    dataCache.count();
  },
  count(): void {
    dataCache.found.length = dataCache.empty.length = dataCache.written.length = 0;
  },
};

export function unstable_cache<Args extends unknown[], Result>(
  load: (...args: Args) => Promise<Result>,
  [name = ""]: string[],
): (...args: Args) => Promise<Result> {
  return async (...args) => {
    const key = JSON.stringify([name, ...args]);
    const hit = kept.get(key);
    if (hit !== undefined) {
      dataCache.found.push(name);
      return JSON.parse(hit) as Result;
    }
    dataCache.empty.push(name);
    const text = JSON.stringify(await load(...args));
    kept.set(key, text);
    dataCache.written.push(name);
    return JSON.parse(text) as Result;
  };
}

export const revalidateTag = (): void => {};
