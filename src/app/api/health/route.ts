import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Kept half a minute by the CDN, and here for an address with a made-up query string, so asking faster than that never
// asks the database. A failure isn't kept: an outage and its end show at once.
const KEPT_MS = 30_000;
const CACHE = { "Cache-Control": "public, max-age=0, s-maxage=30" };
let upUntil = 0;

export const GET = withApiLocale(async function GET() {
  try {
    if (Date.now() >= upUntil) {
      const db = await getDb();
      await db.execute(sql`select 1`);
      upUntil = Date.now() + KEPT_MS;
    }
    return ok({ db: "up" }, { headers: CACHE });
  } catch (error) {
    log.error("health.db_down", error);
    return fail("server_error", "Database unavailable.", 503, NO_STORE);
  }
});
