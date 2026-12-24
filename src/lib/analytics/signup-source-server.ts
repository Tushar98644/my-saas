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

// The browser wrote this cookie, so clean it again. Imported late: a static import would loop.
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
