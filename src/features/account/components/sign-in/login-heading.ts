import { safeNextPath } from "@/features/account/components/sign-in/next-path";
import { isAlertReturn } from "@/features/board/components/home/alert-choice";
import { ROUTES } from "@/components/site/routes";
import { isWithin } from "@/lib/request-path";

const BASE = "https://login.invalid";

// The headings /login can open with besides "Sign in", each prerendered at /login/<variant> (see src/proxy.ts).
export const LOGIN_VARIANTS = ["upgrade", "jobs", "alert"] as const;
export type LoginVariant = (typeof LOGIN_VARIANTS)[number];

export function isLoginVariant(value: string): value is LoginVariant {
  return (LOGIN_VARIANTS as readonly string[]).includes(value);
}

// Where the visitor was going, so the page says why it asks; null for anything else or a next it wouldn't follow.
export function loginVariant(next: string | null | undefined): LoginVariant | null {
  const path = safeNextPath(next, "");
  if (!path) return null;
  const { pathname, searchParams } = new URL(path, BASE);
  // ?pro=<period>: pressed Get Pro on the board or the Pricing page.
  if (["upgrade", "plan", "pro"].some((name) => searchParams.has(name))) return "upgrade";
  if (isWithin(pathname, ROUTES.dashboardJobs)) return "jobs";
  if (isAlertReturn(path)) return "alert";
  return null;
}
