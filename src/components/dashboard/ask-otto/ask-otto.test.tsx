import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Me } from "@/components/account/use-me";
import { ASK_LIMITS } from "@/config/plans";
import { MessagesProvider } from "@/i18n/client";
import { loadMessages } from "@/i18n/messages";
import { ApiClientError } from "@/lib/api/account";
import { AskOtto } from "./ask-otto";
import { AskOttoPanel } from "./ask-otto-panel";
import { askFailure, askGate } from "./ask-state";

const fake = vi.hoisted(() => ({ me: null as Partial<Me> | null }));

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));
vi.mock("@/components/account/use-me", () => ({
  useMe: () => ({
    me: fake.me,
    user: fake.me?.user ?? null,
    loading: false,
    refresh: async () => {},
  }),
  patchMe: () => {},
  refreshMe: async () => {},
}));

async function render(node: React.ReactNode, locale: "en" | "es" = "en") {
  const dashboard = await loadMessages(locale, "dashboard");
  const ui = await loadMessages(locale, "ui");
  const common = await loadMessages(locale, "common");
  return renderToStaticMarkup(
    <MessagesProvider locale={locale} messages={{ dashboard, ui, common }}>
      {node}
    </MessagesProvider>,
  );
}

const user = (plan: "free" | "pro") => ({
  id: "u1",
  email: "ada@example.com",
  plan,
  planInterval: null,
  planRenewsAt: null,
});

beforeEach(() => {
  fake.me = null;
});

describe("the Ask Otto button", () => {
  it("is a named, round button fixed bottom right that the tour can find, with the panel not loaded yet", async () => {
    const html = await render(<AskOtto />);
    expect(html).toMatch(/^<button type="button" data-tour="dashboard-ask" aria-label="Ask Otto"/);
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(
      /class="[^"]*\bfixed\b[^"]*\bright-4\b[^"]*\bbottom-\[max\(1rem,env\(safe-area-inset-bottom\)\)\][^"]*rounded-full/,
    );
    expect(html).toContain("motion-safe:transition");
    expect(html).not.toContain("<dialog");
    // Otto's face is decoration: the button's own label names it.
    expect(html).toContain('aria-hidden="true"');
  });

  it("is named in the reader's language", async () => {
    expect(await render(<AskOtto />, "es")).toContain('aria-label="Pregunta a Otto"');
  });
});

describe("the Ask Otto panel", () => {
  it("opens with a title, the three suggestions and a labelled question box", async () => {
    fake.me = { user: user("free"), ask: { used: 0, limit: ASK_LIMITS.free, period: null } };
    const html = await render(<AskOttoPanel open onOpenChange={() => {}} panelId="ask" />);
    expect(html).toContain("<dialog");
    expect(html).toMatch(/<h2 id="[^"]+"[^>]*>Ask Otto<\/h2>/);
    expect(html).toContain('role="log"');
    for (const text of [
      "How many applications have I sent?",
      "Which jobs fit me?",
      "What should I improve on my resume?",
    ]) {
      expect(html).toContain(text);
    }
    expect(html).toMatch(/<label for="[^"]+" class="sr-only">Ask a question<\/label>/);
    expect(html).toContain('aria-label="Close"');
    expect(html).toContain("Free includes 5 questions in total.");
  });

  it("shows how many are left once some are used", async () => {
    fake.me = { user: user("free"), ask: { used: 4, limit: ASK_LIMITS.free, period: null } };
    const html = await render(<AskOttoPanel open onOpenChange={() => {}} panelId="ask" />);
    expect(html).toContain("1 question left");
  });

  it("shows Free the Pro prompt instead of the box once its questions are used", async () => {
    fake.me = {
      user: user("free"),
      ask: { used: ASK_LIMITS.free, limit: ASK_LIMITS.free, period: null },
    };
    const html = await render(<AskOttoPanel open onOpenChange={() => {}} panelId="ask" />);
    expect(html).toContain("You&#x27;ve used your 5 free questions. Pro gives you 300 a month.");
    expect(html).toContain('href="/account?upgrade=1"');
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("Which jobs fit me?");
  });

  it("draws nothing inside the dialog while closed", async () => {
    const html = await render(<AskOttoPanel open={false} onOpenChange={() => {}} panelId="ask" />);
    expect(html).not.toContain("Ask a question");
  });
});

describe("askGate", () => {
  it("keeps the box open until the questions run out, then picks Pro's prompt or the used-up line", () => {
    expect(askGate("free", undefined)).toEqual({ kind: "open", left: null, limit: null });
    expect(askGate("free", { used: 2, limit: 5, period: null })).toEqual({
      kind: "open",
      left: 3,
      limit: 5,
    });
    expect(askGate("free", { used: 5, limit: 5, period: null })).toEqual({ kind: "pro", limit: 5 });
    expect(askGate("pro", { used: 300, limit: 300, period: null })).toEqual({
      kind: "used",
      limit: 300,
    });
  });
});

describe("askFailure", () => {
  it("reads the route's codes", () => {
    expect(askFailure(new ApiClientError("limit_reached", "x", 429))).toBe("limit");
    expect(askFailure(new ApiClientError("limit_reached", "x", 429, "ai_budget"))).toBe("budget");
    expect(askFailure(new ApiClientError("rate_limited", "x", 429))).toBe("busy");
    expect(askFailure(new ApiClientError("ai_refused", "x", 422))).toBe("refused");
    expect(askFailure(new Error("boom"))).toBe("failed");
  });
});
