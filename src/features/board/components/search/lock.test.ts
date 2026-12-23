import { describe, expect, it } from "vitest";
import { EMPTY_QUERY, queryParams } from "../data/types";
import { queryFromAddress } from "./address";
import { lockOf, nextSearch } from "./lock";

const out = { signedIn: false, pro: false, loading: false };
const unknown = { signedIn: false, pro: false, loading: true };
const free = { signedIn: true, pro: false, loading: false };
const pro = { signedIn: true, pro: true, loading: false };

describe("the lock on a search's later pages", () => {
  it("goes with the next search, also when that is the same one again", () => {
    const second = { ...EMPTY_QUERY, q: "nurse", page: 2 };
    expect(lockOf(second, out).locked).toBe("account");
    const on = nextSearch(second, { workplace: ["remote"] });
    const off = nextSearch(on, { workplace: [] });
    const again = nextSearch(second, { q: "nurse" });
    for (const next of [on, off, again]) expect(lockOf(next, out).locked).toBeNull();
    // What is asked for is the same, cached answer as under the lock.
    expect(queryParams(off)).toBe(queryParams(lockOf(second, out).question));
  });

  it("asks for the first page of a link to a later one, until the account is known", () => {
    const linked = queryFromAddress("?q=nurse&page=3");
    for (const viewer of [out, unknown])
      expect(queryParams(lockOf(linked, viewer).question)).toBe("q=nurse");
    expect(lockOf(linked, out)).toMatchObject({ locked: "account", holding: false });
    expect(lockOf(linked, unknown)).toMatchObject({ locked: null, holding: true });
    for (const viewer of [free, pro])
      expect(lockOf(linked, viewer)).toEqual({ question: linked, locked: null, holding: false });
  });

  it("opens pages 2 to 120 with a free account, and the ones after with Pro alone", () => {
    const page = (page: number) => ({ ...EMPTY_QUERY, page });
    expect(lockOf(page(120), free).locked).toBeNull();
    for (const viewer of [out, free]) expect(lockOf(page(121), viewer).locked).toBe("pro");
    expect(lockOf(page(121), pro).locked).toBeNull();
  });

  it("locks a page the server refused, whatever the account said", () => {
    const refused = lockOf({ ...EMPTY_QUERY, page: 2 }, pro, true);
    expect(refused).toMatchObject({ locked: "account", holding: false });
    expect(refused.question.page).toBe(1);
  });
});
