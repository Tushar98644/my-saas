// A service that didn't answer, or not with what we asked for: never "nothing is wrong". The message goes into the log and
// the emails, so it never holds a key, an address or what the service said.
export class Unread extends Error {
  constructor(
    message: string,
    readonly waitMs = 0,
    readonly status = 0,
    // The service has the question but answers it to nobody yet, so no key helps.
    readonly notYet = false,
  ) {
    super(message);
  }
}

const LONGEST_WAIT_MS = 20_000;

type Ask = RequestInit & { timeoutMs?: number };

export async function ask(
  service: string,
  url: string,
  { timeoutMs = 15_000, ...init }: Ask = {},
): Promise<{ body: unknown; headers: Headers }> {
  for (let retried = false; ; retried = true) {
    let res: Response;
    let text: string;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      text = await res.text();
    } catch {
      throw new Unread(`${service} did not answer`);
    }
    if (res.ok) {
      try {
        return { body: text === "" ? null : JSON.parse(text), headers: res.headers };
      } catch {
        throw new Unread(`${service} gave half an answer`);
      }
    }
    const asked = Number(res.headers.get("retry-after")) * 1_000 || 0;
    const again = res.status === 429 || res.status >= 500;
    if (!again || retried || asked > LONGEST_WAIT_MS)
      throw new Unread(
        `${service} answered ${res.status}`,
        asked,
        res.status,
        /not available yet/i.test(text),
      );
    await new Promise<void>((resolve) => setTimeout(() => resolve(), asked || 1_000));
  }
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const post = (token: string, body: unknown): RequestInit => ({
  method: "POST",
  headers: { ...bearer(token), "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// What an answer must hold. `at` names the place for the log.
export function record(value: unknown, at: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Unread(`${at} is missing`);
  return value as Record<string, unknown>;
}

export function list(value: unknown, at: string): unknown[] {
  if (!Array.isArray(value)) throw new Unread(`${at} is missing`);
  return value;
}

export function count(value: unknown, at: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw new Unread(`${at} is not a number`);
  return value;
}

export function word(value: unknown, at: string): string {
  if (typeof value !== "string") throw new Unread(`${at} is missing`);
  return value;
}
