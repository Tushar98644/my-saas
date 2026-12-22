import { ROUTES } from "@/components/site/routes";
import { SEARCH_KEYS } from "@/features/board/components/data/types";
import { safeNextPath } from "../sign-in/next-path";

// The upgrade finishes on Account, and there is nothing to pick up again on these.
const NOT_A_RETURN = [
  ROUTES.account,
  ROUTES.dashboardAccount,
  ROUTES.pricing,
  ROUTES.login,
  "/api",
  "/auth",
];

// A job opened on the board, or a search and its page.
const ON_THE_BOARD = new RegExp(`[?&](?:job|${SEARCH_KEYS.join("|")})=[^&#]`);

export function upgradeReturnPath(value: string | null | undefined): string | null {
  const path = safeNextPath(value, "");
  // Dot segments can resolve "/.//host" to "//host", which a browser reads as another site.
  if (!path || path.startsWith("//")) return null;
  const pathname = path.split(/[?#]/, 1)[0] ?? "";
  // Home is the job board: only the job or the search the person had there is worth going back to.
  if (pathname === ROUTES.home) return ON_THE_BOARD.test(path) ? path : null;
  const blocked = NOT_A_RETURN.some((root) => pathname === root || pathname.startsWith(`${root}/`));
  return blocked ? null : path;
}

export function returnPathHere(): string | null {
  if (typeof window === "undefined") return null;
  const { pathname, search, hash } = window.location;
  return upgradeReturnPath(`${pathname}${search}${hash}`);
}
