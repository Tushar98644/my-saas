import { eq, getTableColumns, sql, type SQL } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { asPlan, type PlanId } from "@/config/plans";
import { getDb } from "@/db/client";
import { users, type UserRow } from "@/db/schema";
import { part, selecting, together, type Part, type Parts, type RowsOf } from "@/db/together";
import { reportShut } from "@/lib/limits/ceiling";
import { firstRefused, limitParts, type AnyonesLimit, type Refusal } from "@/lib/limits/rate-limit";
import { log } from "@/lib/log";
import { SESSION_HINT_COOKIE } from "@/features/account/components/sign-in/session-hint";
import { authCookieOptions, isAuthCookie } from "@/features/auth/lib/supabase/cookies";
import {
  createSupabaseServerClient,
  supabaseAuthConfigured,
  type ServerSupabase,
} from "@/features/auth/lib/supabase/server";
import { ensureUser, isUserId, toSessionUser, type AuthIdentity } from "@/features/auth/lib/users";
import { clearDevSession, devUserPart } from "./dev";
import { devAuthActive } from "./dev-mode";
import { authErrorFields, isOutage, isSignedOutError } from "./supabase-errors";
import type { AccountBilling, AuthMode, SessionUser } from "./types";

export function authMode(): AuthMode {
  if (devAuthActive()) return "dev";
  return supabaseAuthConfigured() ? "supabase" : "off";
}

export type CurrentAccount = {
  user: SessionUser;
  billing: AccountBilling;
  creditCents: number;
};

// The account's id where the statement's other parts can use it: known, or read by its first part.
export type AccountId = string | SQL<string>;
export const SIGNED_IN_ID = sql<string>`(select "id" from "user")`;

// What a route wants from the one statement that finds its account.
export type Ask<P extends Parts> = {
  // More of the account's rows, by part name.
  reads?: (id: AccountId, now: number) => P;
  // Those parts write too, so they wait for the session check, as counting does.
  writes?: boolean;
  // Limits of this account the call counts against, each only once the one before allowed it. Asked for before the
  // session is checked, so it reads the request and nothing else.
  limits?: () => Promise<readonly AccountLimit[]>;
  // The plans the limits count; a route refuses the others itself, so their calls use nothing up.
  counted?: (plan: PlanId) => boolean;
};

// `key` as the limit is stored, up to where the account's id ends it.
// `shared`: many accounts' total, so the owner hears of it when it is used up.
export type AccountLimit = AnyonesLimit & { shared?: boolean };

export type SignedIn<P extends Parts> = CurrentAccount & {
  rows: RowsOf<P>;
  // The limit that refused the call, when one did, and whether it was many accounts' total: nothing this one did.
  refused: (Refusal & { shared: boolean }) | null;
  now: number;
};

export type AccountRead<P extends Parts> = {
  row: UserRow | null;
  rows: RowsOf<P>;
  refused: SignedIn<P>["refused"];
};

// Who is asking and what they may do, in one round trip. `who` finds the users row; everything else hangs off it.
export async function readAccount<P extends Parts, Extra extends Parts = Record<never, never>>(
  who: Part<UserRow>,
  id: AccountId,
  ask: Pick<Ask<P>, "reads" | "counted">,
  limits: readonly AccountLimit[],
  now: number,
  also?: Extra,
): Promise<AccountRead<P> & { also: RowsOf<Extra> }> {
  const { counted, reads } = ask;
  const plans = counted
    ? sql` where "plan" in ${users.plan.enumValues.filter((stored) => counted(asPlan(stored)))}`
    : sql``;
  const answer = (await together(await getDb(), {
    user: who,
    ...also,
    ...reads?.(id, now),
    // Last, so a limit's `when` can look at what was read.
    ...limitParts(limits, now, sql`from "user"${plans}`, SIGNED_IN_ID),
  } as Parts)) as RowsOf<P> &
    RowsOf<Extra> & { user: UserRow[] } & Record<string, { count: number }[]>;
  const row = answer.user[0] ?? null;
  const hit = firstRefused(limits, answer, now);
  const full = hit && limits[hit.index];
  if (full?.shared) reportShut(full.key);
  const refused = hit && { ...hit, shared: full?.shared === true };
  return { row, rows: answer, also: answer, refused };
}

export function accountOf(row: UserRow): CurrentAccount {
  return {
    user: toSessionUser(row),
    billing: {
      planStatus: row.planStatus,
      billingCustomerId: row.billingCustomerId,
      billingSubscriptionId: row.billingSubscriptionId,
    },
    creditCents: row.creditCents,
  };
}

// The signed-in account with what the route asked for, in one statement beside the session check. getUser, not
// getClaims: a revoked session stops at once. Throws so an outage signs nobody out.
export async function signedIn<P extends Parts = Record<never, never>>(
  ask: Ask<P> = {},
  now = Date.now(),
): Promise<SignedIn<P> | null> {
  const answer = ({ row, rows, refused }: AccountRead<P>) =>
    row && { ...accountOf(row), rows, refused, now };

  if (devAuthActive()) {
    const who = await devUserPart(now);
    if (!who) return null;
    return answer(await readAccount(who, SIGNED_IN_ID, ask, (await ask.limits?.()) ?? [], now));
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  // Reading may overlap the check, which decides what is used; writing and counting wait for it, so a forged cookie
  // can't change anything of somebody's or use up their limits.
  const asked = (async () => (await ask.limits?.()) ?? [])();
  const early = asked.then(
    (limits) => (ask.writes || limits.length > 0 ? null : readEarly(supabase, ask, now)),
    // Thrown again below, to someone who is signed in.
    () => null,
  );
  const identity = await checkedIdentity(supabase);
  if (!identity) return null;
  const [claimed, limits] = await Promise.all([early, asked]);
  const read = () => readById(identity.id, ask, limits, now);
  const first = claimed?.id === identity.id ? claimed.read : await read();
  const row = await ensureUser(identity, now, first.row);
  // An account's very first request had no row to count or read by.
  const { rows, refused } = first.row || !(ask.reads || limits.length) ? first : await read();
  return answer({ row, rows, refused });
}

export type LaterAccount<P extends Parts> = {
  parts: Parts;
  found: (rows: Record<string, unknown[]>) => void;
  check: () => Promise<SignedIn<P> | null>;
};

// For a route that needs its account only sometimes: `parts` go with its first statement, for the id the cookie
// claims, and `check` asks Supabase whether those rows may be used. Until then they say nothing about who is asking.
export async function signedInLater<P extends Parts = Record<never, never>>(
  ask: Pick<Ask<P>, "reads"> = {},
  now = Date.now(),
): Promise<LaterAccount<P>> {
  const supabase = devAuthActive() ? null : await createSupabaseServerClient();
  const id = supabase && (await claimedId(supabase).catch(() => null));
  let read: AccountRead<P> | null = null;
  return {
    parts: id ? { user: userPart(id), ...ask.reads?.(id, now) } : {},
    found: (rows) => {
      const [row = null] = (rows.user ?? []) as UserRow[];
      read = { row, rows: rows as RowsOf<P>, refused: null };
    },
    check: async () => {
      if (!supabase || !read?.row) return signedIn(ask, now);
      const identity = await checkedIdentity(supabase);
      if (!identity) return null;
      if (identity.id !== id) return signedIn(ask, now);
      const row = await ensureUser(identity, now, read.row);
      return { ...accountOf(row), rows: read.rows, refused: null, now };
    },
  };
}

export const getCurrentAccount = cache(async (): Promise<CurrentAccount | null> => signedIn());

export async function getCurrentUser(): Promise<SessionUser | null> {
  return (await getCurrentAccount())?.user ?? null;
}

async function readById<P extends Parts>(
  id: string,
  ask: Ask<P>,
  limits: readonly AccountLimit[],
  now: number,
): Promise<AccountRead<P>> {
  return readAccount(userPart(id), id, ask, limits, now);
}

const userPart = (id: string) =>
  part(getTableColumns(users), (row) =>
    selecting.select(row).from(users).where(eq(users.id, id)).limit(1),
  );

async function checkedIdentity(supabase: ServerSupabase): Promise<AuthIdentity | null> {
  const startedAt = Date.now();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    if (isSignedOutError(error)) return null;
    log.warn("auth.get_user_failed", {
      ...authErrorFields(error),
      durationMs: Date.now() - startedAt,
    });
    throw new Error("Supabase Auth is unavailable", { cause: error });
  }
  const { id, email } = data.user;
  return email ? { id, email } : null;
}

// The JWT alone (signature checked, revocation not): only for choices that grant nothing. `unsure`: Supabase itself
// failed, which says nothing about the session.
export async function sessionHint(): Promise<{ id: string | null; unsure: boolean }> {
  if (devAuthActive()) return { id: (await getCurrentUser())?.id ?? null, unsure: false };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { id: null, unsure: false };
  const { data, error } = await supabase.auth.getClaims();
  return { id: data?.claims.sub ?? null, unsure: error !== null && isOutage(error) };
}

export const currentUserIdHint = async () => (await sessionHint()).id;

export { hasSessionCookie } from "./session-cookie";

export async function clearSession(): Promise<void> {
  // First: left behind, /login would take the person for signed in.
  (await cookies()).delete(SESSION_HINT_COOKIE);
  if (devAuthActive()) return clearDevSession();
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error && !isSignedOutError(error)) log.warn("auth.sign_out_failed", authErrorFields(error));
  }
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (isAuthCookie(name)) jar.delete({ name, ...authCookieOptions() });
  }
}

type EarlyRead<P extends Parts> = { id: string; read: AccountRead<P> };

// The cookie's own claim, unchecked: it only lets the read overlap getUser(), which decides.
async function readEarly<P extends Parts>(
  supabase: ServerSupabase,
  ask: Ask<P>,
  now: number,
): Promise<EarlyRead<P> | null> {
  try {
    const id = await claimedId(supabase);
    return id ? { id, read: await readById(id, ask, [], now) } : null;
  } catch {
    return null;
  }
}

async function claimedId(supabase: ServerSupabase): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return subjectOf(data.session?.access_token);
}

function subjectOf(token: string | undefined): string | null {
  const payload = token?.split(".")[1];
  if (!payload) return null;
  try {
    const { sub } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub?: unknown };
    return typeof sub === "string" && isUserId(sub) ? sub : null;
  } catch {
    return null;
  }
}
