import type { UserRow } from "@/db/schema";
import { parseSourceCookie, SOURCE_COOKIE, type SignupSource } from "./signup-source";

export type SignupSourceColumns = Pick<
  UserRow,
  | "signupPath"
  | "signupReferrer"
  | "signupUtmSource"
  | "signupUtmMedium"
  | "signupUtmCampaign"
  | "signupRef"
>;

// The visitor's otto_src cookie, cleaned again here: the browser wrote it, so it is never trusted as is.
// Null outside a request (scripts, tests) or when there is none. Imported late: users.ts is loaded by the
// test helpers that mock next/headers, so a static import would close that loop.
export async function readSignupSource(): Promise<SignupSource | null> {
  try {
    const { cookies } = await import("next/headers");
    return parseSourceCookie((await cookies()).get(SOURCE_COOKIE)?.value);
  } catch {
    return null;
  }
}

export function signupSourceColumns(source: SignupSource | null): SignupSourceColumns {
  return {
    signupPath: source?.path ?? null,
    signupReferrer: source?.referrer ?? null,
    signupUtmSource: source?.utmSource ?? null,
    signupUtmMedium: source?.utmMedium ?? null,
    signupUtmCampaign: source?.utmCampaign ?? null,
    signupRef: source?.ref ?? null,
  };
}

export function signupSourceFields(source: SignupSource | null) {
  return {
    landing_path: source?.path,
    referrer_host: source?.referrer,
    utm_source: source?.utmSource,
    utm_medium: source?.utmMedium,
    utm_campaign: source?.utmCampaign,
    ref: source?.ref,
  };
}
