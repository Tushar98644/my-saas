import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { DEV_SESSION_COOKIE } from "./dev-mode";
import { isAuthCookie } from "./supabase/cookies";

async function sessionCookies() {
  return (await cookies())
    .getAll()
    .filter(
      ({ name }) =>
        name === DEV_SESSION_COOKIE || (isAuthCookie(name) && !name.includes("-code-verifier")),
    );
}

export const hasSessionCookie = async (): Promise<boolean> => (await sessionCookies()).length > 0;

export async function sessionCookieKey(): Promise<string | null> {
  const carried = await sessionCookies();
  if (carried.length === 0) return null;
  const text = carried.map(({ name, value }) => `${name}=${value}`).join(";");
  return createHash("sha256").update(text).digest("base64url").slice(0, 22);
}
