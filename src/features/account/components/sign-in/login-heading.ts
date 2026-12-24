import { safeNextPath } from "@/features/account/components/sign-in/next-path";
import { isAlertReturn } from "@/features/board/components/home/alert-choice";
import { ROUTES } from "@/components/site/routes";
import { isWithin } from "@/lib/request-path";

const BASE = "https://login.invalid";

export const LOGIN_VARIANTS = ["upgrade", "tailor", "jobs", "alert"] as const;
export type LoginVariant = (typeof LOGIN_VARIANTS)[number];

export function isLoginVariant(value: string): value is LoginVariant {
  return (LOGIN_VARIANTS as readonly string[]).includes(value);
}

export function loginVariant(next: string | null | undefined): LoginVariant | null {
  const path = safeNextPath(next, "");
  if (!path) return null;
  const { pathname, searchParams } = new URL(path, BASE);
  if (["upgrade", "plan", "pro"].some((name) => searchParams.has(name))) return "upgrade";
  if (pathname === ROUTES.dashboardJobs && searchParams.has("tailor")) return "tailor";
  if (pathname === ROUTES.studio && searchParams.has("job")) return "tailor";
  if (isWithin(pathname, ROUTES.dashboardJobs)) return "jobs";
  if (isAlertReturn(path)) return "alert";
  return null;
}
