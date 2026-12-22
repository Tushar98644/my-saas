// Not the session and not a secret: a flag scripts can read, since the auth cookies are httpOnly. Its value names the
// account loosely, so a tab can tell that somebody else signed in.
export const SESSION_HINT_COOKIE = "otto_si";

// Browsers keep a cookie 400 days at most.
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

// Left alone when it's right already: Safari keeps a cookie a script wrote for 7 days only, and /api/me sets it for longer.
export function setSessionHint(userId: string): void {
  const hint = sessionHintOf(userId);
  if (typeof document !== "undefined" && sessionHint() !== hint)
    write(hint, SESSION_HINT_MAX_AGE_S);
}

export function clearSessionHint(): void {
  if (hasSessionHint()) write("", 0);
}
