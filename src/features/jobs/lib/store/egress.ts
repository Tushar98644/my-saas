// Supabase Free allows 5 GB of egress a month; only the big daily reads count, so it is a floor.

let bytes = 0;

function valueBytes(value: unknown): number {
  if (value === null || value === undefined) return 4;
  if (typeof value === "string") return 4 + Buffer.byteLength(value);
  if (Array.isArray(value)) return 4 + 2 + value.reduce<number>((n, v) => n + valueBytes(v) - 3, 0);
  if (value instanceof Uint8Array) return 4 + 2 + value.length * 2;
  if (value instanceof Date) return 4 + 29;
  if (typeof value === "object") return 4 + JSON.stringify(value).length;
  return 4 + String(value).length;
}

export function noteRead<T extends object>(rows: readonly T[]): readonly T[] {
  for (const row of rows) {
    bytes += 7;
    for (const value of Object.values(row)) bytes += valueBytes(value);
  }
  return rows;
}

export function noteBytes(n: number): void {
  bytes += n;
}

export const readBytes = (): number => bytes;

export function egressLine(read: number = bytes): string {
  const mb = read / 1_048_576;
  const month = (read * 30) / 1_073_741_824;
  return `about ${mb.toFixed(1)} MB read from the database (about ${month.toFixed(2)} GB a month at this rate; Supabase Free allows 5 GB)`;
}
