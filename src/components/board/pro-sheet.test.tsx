import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EN as en, inEnglish } from "@/components/dashboard/messages-testing";
import { PRICES_USD } from "@/config/plans";
import { filterChips } from "./filters";
import { ProOffer } from "./pro-sheet";
import { EMPTY_QUERY, type BoardQuery } from "./types";
import { wordsFor } from "./words";

const me = vi.hoisted(() => ({
  billing: { mode: "dodo", offer: { pro: ["2week", "month", "3month"] } },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/account/use-me", () => ({
  useMe: () => ({ me, user: null, loading: false }),
}));
// The products are live: nothing here may ask for a checkout.
vi.mock("@/components/account/use-billing-redirect", () => ({
  useBillingRedirect: () => ({ go: vi.fn(), pending: false }),
}));

const text = (who: "out" | "free" | "pro", reason: string | null = null) =>
  renderToStaticMarkup(inEnglish(<ProOffer reason={reason} start="month" who={who} />));

describe("the Get Pro sheet", () => {
  it("shows the reason, the three prices and one way on", () => {
    const html = text("free", "The apply link is on Pro.");
    expect(html).toContain("The apply link is on Pro.");
    for (const price of Object.values(PRICES_USD.pro)) expect(html).toContain(`$${price}<`);
    expect(html).toContain(`Continue, $${PRICES_USD.pro.month}`);
    expect(html).toContain("every month until you cancel");
  });

  it("asks a signed-out person to sign in first", () => {
    const html = text("out");
    expect(html).toContain("Sign in to get Pro");
    expect(html).not.toContain("Continue, $");
  });

  it("offers nothing to buy on Pro, or while billing is off", () => {
    expect(text("pro")).not.toContain("$");
    me.billing.mode = "disabled";
    expect(text("free")).not.toContain("Continue, $");
    me.billing.mode = "dodo";
  });
});

describe("filter chips", () => {
  const query: BoardQuery = {
    ...EMPTY_QUERY,
    q: "nurse",
    where: "london",
    posted: "7d",
    role: ["data", "sales"],
    workplace: ["remote", "hybrid"],
    level: ["mid"],
    region: ["europe"],
    type: ["contract"],
    country: ["GB"],
    startup: true,
    pay: true,
    visa: true,
  };

  it("gives every filter that is on a chip that takes off only that one", () => {
    const chips = filterChips(query, wordsFor("en", en.board));
    expect(chips).toHaveLength(12);
    const remote = chips.find((chip) => chip.label === "Remote")!;
    expect(remote.patch).toEqual({ workplace: ["hybrid"] });
    expect(chips.find((chip) => chip.label === "Sales")!.patch).toEqual({ role: ["data"] });
  });
});
