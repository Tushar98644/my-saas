import { MINUTE_MS } from "@/lib/time";

// Days on the person's own calendar: when today started where they are.

const DAY_PARTS = { year: "numeric", month: "2-digit", day: "2-digit" } as const;

export function knownTimeZone(timeZone: string | null | undefined): string {
  if (!timeZone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

// The date where the person is, as YYYY-MM-DD.
export function dayIn(at: number, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { ...DAY_PARTS, timeZone })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Minutes ahead of UTC at that moment; null for a zone nobody knows.
export function offsetMinutes(timeZone: string, at: number): number | null {
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
      .formatToParts(at)
      .find((part) => part.type === "timeZoneName")?.value;
    const match = name ? /^GMT(?:([+-])(\d{1,2})(?::(\d{2}))?)?$/.exec(name) : null;
    if (!match) return null;
    const minutes = Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
    return match[1] === "-" ? -minutes : minutes;
  } catch {
    return null;
  }
}

// The moment a day starts in a time zone, checked twice so a clock change that night is caught.
export function startOfDay(day: string, timeZone: string): number {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  const first = offsetMinutes(timeZone, midnight) ?? 0;
  const guess = midnight - first * MINUTE_MS;
  const second = offsetMinutes(timeZone, guess) ?? first;
  return second === first ? guess : midnight - second * MINUTE_MS;
}
