// Not a secret and not the session: a flag scripts can read, since the auth cookies are httpOnly.
export const SESSION_HINT_COOKIE = "otto_si";

// The last answer about the reader, for this browser. A new shape of `Me` needs a new key.
export const KEPT_ME_KEY = "otto.me.1";

const SESSION_HINT_MAX_AGE_S = 400 * 24 * 60 * 60;

export function sessionHintHeader(userId: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_HINT_COOKIE}=${sessionHintOf(userId)}; Max-Age=${SESSION_HINT_MAX_AGE_S}; Path=/; SameSite=Lax${secure}`;
}

export function sessionHintOf(userId: string): string {
  return userId.slice(0, 8);
}

function write(value: string, maxAgeS: number): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_HINT_COOKIE}=${value}; Max-Age=${maxAgeS}; Path=/; SameSite=Lax${secure}`;
}

export function sessionHint(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${SESSION_HINT_COOKIE}=`;
  const entry = document.cookie.split("; ").find((one) => one.startsWith(prefix));
  return entry ? entry.slice(prefix.length) : null;
}

export function hasSessionHint(): boolean {
  return sessionHint() !== null;
}

// Left alone when right: Safari keeps a cookie written by a script for only 7 days.
export function setSessionHint(userId: string): void {
  const hint = sessionHintOf(userId);
  if (typeof document !== "undefined" && sessionHint() !== hint)
    write(hint, SESSION_HINT_MAX_AGE_S);
}

export function clearSessionHint(): void {
  if (hasSessionHint()) write("", 0);
}
