import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { companyAlerts } from "@/db/schema";
import { jsonRequest, resetDb } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import type { CompanyPageData } from "@/features/jobs/lib/feed/company-pages";
import type { EmailMessage } from "@/features/notifications/lib/email";
import { GET as confirmPage, POST as confirm } from "./confirm/route";
import { POST } from "./route";
import { GET as stopPage, POST as stop } from "./unsubscribe/route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const sent: EmailMessage[] = [];
let emailOn = true;
vi.mock("@/features/notifications/lib/email", async (original) => ({
  ...(await original<typeof import("@/features/notifications/lib/email")>()),
  emailSender: () =>
    emailOn
      ? {
          async sendBatch(messages: EmailMessage[]) {
            sent.push(...messages);
            return { sent: messages.length, failed: 0 };
          },
        }
      : null,
  mailPostalAddress: () => "1 Test Street",
}));

vi.mock("@/features/jobs/lib/feed/company-page-read", () => ({
  companyPage: async (slug: string): Promise<Partial<CompanyPageData> | null> =>
    slug === "stripe" ? { slug: "stripe", name: "Stripe" } : null,
}));

const ORIGIN = "https://www.ottosensei.com";
const PATH = "/api/company-alerts";
const ask = (body: unknown, ip?: string) => POST(jsonRequest(PATH, body, ip ? { ip } : {}));
const tokenIn = (message: EmailMessage | undefined) =>
  /confirm\?t=([A-Za-z0-9_-]{32})/.exec(message?.text ?? "")?.[1] ?? "";

beforeAll(() => {
  process.env.NEXT_PUBLIC_APP_URL = ORIGIN;
  resetEnvForTests();
});
afterAll(() => {
  delete process.env.NEXT_PUBLIC_APP_URL;
  resetEnvForTests();
});
beforeEach(async () => {
  await resetDb();
  sent.length = 0;
  emailOn = true;
});

describe("POST /api/company-alerts", () => {
  it("stores the sign-up unconfirmed and sends one confirmation in the page's language", async () => {
    const res = await ask({ email: "Ada@Example.com", company: "stripe", locale: "de" });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("ada@example.com");
    expect(sent[0]?.subject).toBe("Bestätige deine E-Mails zu Jobs bei Stripe");
    const rows = await (await getDb()).select().from(companyAlerts);
    expect(rows).toMatchObject([{ email: "ada@example.com", company: "stripe", locale: "de" }]);
    expect(rows[0]?.confirmedAt).toBeNull();
  });

  it("refuses a bad email or an unknown company, and quietly drops a filled trap field", async () => {
    expect((await ask({ email: "ada@", company: "stripe", locale: "en" })).status).toBe(400);
    expect((await ask({ email: "ada@example.com", company: "nope", locale: "en" })).status).toBe(
      404,
    );
    const trapped = await ask({
      email: "ada@example.com",
      company: "stripe",
      locale: "en",
      website: "https://spam.example",
    });
    expect(trapped.status).toBe(200);
    expect(sent).toHaveLength(0);
    expect(await (await getDb()).select().from(companyAlerts)).toEqual([]);
  });

  it("limits sign-ups for one address a day", async () => {
    const statuses: number[] = [];
    for (let n = 0; n < 4; n++) {
      statuses.push(
        (
          await ask(
            { email: "ada@example.com", company: "stripe", locale: "en" },
            `198.51.100.${n}`,
          )
        ).status,
      );
    }
    expect(statuses).toEqual([200, 200, 200, 429]);
  });

  it("is off, storing nothing, without an email service", async () => {
    emailOn = false;
    expect((await ask({ email: "ada@example.com", company: "stripe", locale: "en" })).status).toBe(
      503,
    );
    expect(await (await getDb()).select().from(companyAlerts)).toEqual([]);
  });
});

describe("the confirm and unsubscribe links", () => {
  it("only confirm on the button's post, not on the GET a mail scanner makes", async () => {
    await ask({ email: "ada@example.com", company: "stripe", locale: "en" });
    const token = tokenIn(sent[0]);
    const url = `${ORIGIN}/api/company-alerts/confirm?t=${token}`;
    const asked = await confirmPage(new Request(url));
    expect(await asked.text()).toContain("Get an email when Stripe posts new jobs");
    expect((await (await getDb()).select().from(companyAlerts))[0]?.confirmedAt).toBeNull();
    const done = await confirm(new Request(url, { method: "POST" }));
    expect(await done.text()).toContain("Done. We&#39;ll email you when Stripe posts new jobs.");
    expect((await (await getDb()).select().from(companyAlerts))[0]?.confirmedAt).not.toBeNull();
    expect(
      (await confirm(new Request(`${ORIGIN}/api/company-alerts/confirm?t=bad`, { method: "POST" })))
        .status,
    ).toBe(400);
  });

  it("unsubscribe in one click from the mail app's post, and the page asks before it deletes", async () => {
    await ask({ email: "ada@example.com", company: "stripe", locale: "en" });
    const token = tokenIn(sent[0]);
    const url = `${ORIGIN}/api/company-alerts/unsubscribe?t=${token}`;
    expect(await (await stopPage(new Request(url))).text()).toContain(
      "Stop every company job email to this address?",
    );
    expect(await (await getDb()).select().from(companyAlerts)).toHaveLength(1);
    const res = await stop(new Request(url, { method: "POST" }));
    expect(res.status).toBe(200);
    expect(await (await getDb()).select().from(companyAlerts)).toEqual([]);
  });
});
