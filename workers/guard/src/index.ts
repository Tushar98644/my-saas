import { DAY, HOUR, MINUTE, numbers, setting, type Env, type Scheduled } from "./config";
import { send } from "./email";
import { Unread } from "./http";
import { morningMail } from "./morning";
import { loadState, saveState, tell, type State } from "./state";
import { vercel } from "./vercel";
import { watch, type Seen } from "./watch";
import { blind } from "./words";

const MORNING = 2.5 * HOUR; // 02:30 UTC, 08:00 in India, when the day of every service has closed.

const worker = {
  scheduled: ({ scheduledTime }: Scheduled, env: Env): Promise<void> => run(env, scheduledTime),
};
export default worker;

// Cloudflare may start the same run twice. Both have the same `now`, so they ask the firewall for the same thing and give
// their emails the same key.
export async function run(env: Env, scheduledTime: number): Promise<void> {
  // Half set up it couldn't tell anybody what it sees: nothing is done or remembered.
  for (const name of ["RESEND_API_KEY", "EMAIL_FROM", "ALERT_TO"] as const) setting(env, name);
  const now = Math.floor(scheduledTime / MINUTE) * MINUTE;
  const state = await loadState(env);
  if (state.lastRun === now) return;
  state.lastRun = now;

  const today = new Date(now).toISOString().slice(0, 10);
  // The very first run sends one at once, so that the owner sees that it works.
  const first = state.morning === "";
  const morning = first || (state.morning !== today && now % DAY >= MORNING);
  const save = () => saveState(env, state);
  const look = { now, act: env.GUARD_MODE === "act", n: numbers(env), state, save };

  let seen: Seen = { firewall: null, day: null, problems: [] };
  try {
    seen = await watch(look, vercel(env, state.waitUntil > now), morning, env);
  } catch (error) {
    seen.problems.push(error);
  }
  judge(state, now, seen.problems);
  if (morning) {
    const mail = await morningMail(env, look, seen);
    state.outbox.push({ key: first ? `first-${now}` : `morning-${today}`, ...mail });
    state.morning = today;
  }

  // What the guard can't remember it would send every five minutes. When this fails the run ends here, in silence, and
  // the outside monitor tells the owner.
  await save();
  if (state.outbox.length > 0) {
    await sendAll(env, state, now);
    // Should this fail, the same emails go out again with the same keys, and Resend drops them.
    await save().catch((error: unknown) => console.warn(`guard: not saved: ${String(error)}`));
  }

  if (!env.HEARTBEAT_URL) return;
  // The guard works but nobody can read its emails: that is not silence, and no reason to switch its rules off.
  const stuck = state.stuck >= 3;
  await fetch(`${env.HEARTBEAT_URL.trim()}${stuck ? "/fail" : ""}`, {
    method: "POST",
    body: stuck ? "The guard works, but its emails don't go out." : "The guard works.",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}

async function sendAll(env: Env, state: State, now: number): Promise<void> {
  const unsent = [];
  for (const mail of state.outbox) {
    try {
      const quota = await send(env, mail);
      if (quota) state.emails = { ...quota, at: now };
    } catch (error) {
      console.warn(`guard: an email waits for the next run: ${String(error)}`);
      unsent.push(mail);
    }
  }
  state.outbox = unsent.slice(-10);
  state.stuck = unsent.length > 0 ? state.stuck + 1 : 0;
}

function judge(state: State, now: number, problems: unknown[]): void {
  state.failed = problems.length === 0 ? 0 : state.failed + 1;
  for (const problem of problems) {
    console.warn(`guard: ${String(problem)}`);
    if (problem instanceof Unread && problem.waitMs > 0) state.waitUntil = now + problem.waitMs;
  }
  const last = problems[0];
  if (state.failed >= 3)
    tell(state, now, "blind", blind(last instanceof Unread ? last.message : "an odd answer"));
}
