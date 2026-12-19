import { describe, expect, it, vi } from "vitest";
import { EMPTY_QUERY, type BoardResponse } from "./types";
import { corrected } from "./use-board";

const answer = (total: number, didYouMean?: string) => ({ total, didYouMean }) as BoardResponse;
const typo = { ...EMPTY_QUERY, q: "enginer", where: "london" };

describe("a misspelled search", () => {
  it("shows the corrected search's jobs, with the same place and filters", async () => {
    const ask = vi.fn(async () => answer(10));
    const fix = await corrected(typo, answer(0, "engineer"), null, ask);
    expect(fix?.query).toEqual({ ...typo, q: "engineer" });
    expect(ask).toHaveBeenCalledWith({ ...typo, q: "engineer" });
  });

  it("stays as typed when asked for, when it has jobs, or when nothing is closer", async () => {
    const ask = vi.fn(async () => answer(0));
    expect(await corrected(typo, answer(0, "engineer"), "enginer", ask)).toBeNull();
    expect(await corrected(typo, answer(2, "engineer"), null, ask)).toBeNull();
    expect(await corrected(typo, answer(0), null, ask)).toBeNull();
    expect(ask).not.toHaveBeenCalled();
    expect(await corrected(typo, answer(0, "engineer"), null, ask)).toBeNull();
  });
});
