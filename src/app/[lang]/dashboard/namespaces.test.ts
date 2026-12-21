import { describe, expect, it } from "vitest";
import { LOCALES, type Locale } from "@/i18n/config";
import type { Namespace } from "@/i18n/messages";
import { pickMessages } from "@/i18n/server";
import { DASHBOARD_NAMESPACES } from "./namespaces";

// MessagesFor puts these into every full dashboard load (about 76 KB in English and 87 KB in German today, the weekly recap's 7 KB included); a page's own namespaces come on top (Interview prep about 15 KB more, Applications about 7 KB). Room for the rest of the dashboard, not for a stray namespace.
// Raised from 90 KB when the sign-in, upgrade and share dialogs, Otto's limit lines, the bell, feedback and the first-run tour joined the layout.
// Raised to 115 KB for the Jobs map, company panel, filters and alerts (French and German reached about 111 KB with Interview prep).
const BUDGET_BYTES = 115_000;

async function payloadBytes(locale: Locale, namespaces: readonly Namespace[]): Promise<number> {
  return Buffer.byteLength(JSON.stringify(await pickMessages(locale, namespaces)));
}

describe("the dashboard's messages payload", () => {
  it.each(LOCALES)("stays under the budget in %s", async (locale) => {
    expect(await payloadBytes(locale, DASHBOARD_NAMESPACES)).toBeLessThan(BUDGET_BYTES);
  });

  it("sends only the dashboard's namespaces", async () => {
    expect(Object.keys(await pickMessages("en", DASHBOARD_NAMESPACES)).sort()).toEqual(
      [...DASHBOARD_NAMESPACES].sort(),
    );
  });
});
