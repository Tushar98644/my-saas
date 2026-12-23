// Frees plans left by test payments; a dry run without --apply, --help lists the modes.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionTarget, DIRECT_URL_VARS, directDatabaseUrl } from "../../src/db/connection";
import * as schema from "../../src/db/schema";
import {
  parseResetArgs,
  resetBilling,
  RESET_USAGE,
} from "../../src/features/billing/lib/billing-reset";
import { DODO_API_URL, keyEnvironment } from "../../src/features/billing/lib/dodo-catalog";

const MODE_LABEL = {
  paddle: "Mode: Paddle sandbox leftovers (accounts holding ids in Paddle's format).",
  "go-live": "Mode: go-live (every account with billing state, Dodo test-mode ids included).",
};

// Once anyone has paid for real, a reset puts them on Free while Dodo keeps charging them.
async function refuseAfterLivePayments() {
  const key = process.env.DODO_API_KEY;
  if (keyEnvironment(key) !== "live") {
    throw new Error("--apply needs the live DODO_API_KEY, to check that nobody has paid yet.");
  }
  for (const path of ["/payments?status=succeeded", "/subscriptions?status=active"]) {
    const response = await fetch(`${DODO_API_URL.live}${path}&page_size=1`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15_000),
    });
    const { items } = (await response.json()) as { items?: unknown[] };
    if (!response.ok || items?.length !== 0) {
      throw new Error(`Refused: live Dodo has a result for ${path}, or didn't answer.`);
    }
  }
}

async function main() {
  const parsed = parseResetArgs(process.argv.slice(2));
  if (parsed.action === "help") {
    console.log(RESET_USAGE);
    return;
  }
  if (parsed.action === "error") {
    console.error(`${parsed.message}\n\n${RESET_USAGE}`);
    process.exit(1);
  }
  const { mode, apply } = parsed;
  if (apply) await refuseAfterLivePayments();
  const rawUrl = directDatabaseUrl();
  if (!rawUrl) {
    console.error(
      `No database URL. Set one of: ${DIRECT_URL_VARS.join(", ")} (see docs/setup.md).`,
    );
    process.exit(1);
  }
  const target = connectionTarget(rawUrl);
  const sql = postgres(target.url, { ssl: target.ssl, max: 1, prepare: false, onnotice: () => {} });
  try {
    console.log(`Database: ${new URL(target.url).host}`);
    console.log(MODE_LABEL[mode]);
    const counts = await resetBilling(drizzle(sql, { schema }), { mode, apply });
    console.log(
      [
        `Users to reset: ${counts.users} (${counts.paidUsers} on a paid plan).`,
        `Records of who has paid to delete: ${counts.paidRecords}.`,
      ].join("\n"),
    );
    if (!apply) {
      console.log(`Dry run: nothing changed.\n\n${RESET_USAGE}`);
      return;
    }
    console.log("Done: those users are on Free with no billing ids, and those records are gone.");
    if (mode === "go-live") {
      console.log("Switch DODO_ENVIRONMENT to live now, and never run --go-live --apply again.");
    }
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
