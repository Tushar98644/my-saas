import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { emptyResume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { loadResult, saveTailorResult, type SavedResult, type SavedWriting } from "../session";
import { TailorResults } from "./tailor-results";

const ui = vi.hoisted(() => ({
  write: () => {},
  copy: () => {},
  letter: null as unknown as PromiseWithResolvers<SavedWriting>,
}));

vi.mock("@/i18n/client", () => ({
  useMessages: () => ({ results: { label: "", gone: "", goneNote: "" }, reasons: {} }),
}));
vi.mock("@/features/account/components/upgrade/pro-tools", () => ({
  roomForTailoredCopy: async () => true,
}));
vi.mock("@/features/letters/lib/client", () => ({
  keepWriting: async () => ({ id: "w1" }),
  keepEdit: vi.fn(),
}));
vi.mock("../letter/use-writing", () => ({
  useWriting: () => ({ letter: () => ui.letter.promise, dialogs: null }),
}));
vi.mock("../apply", () => ({
  applyTailorChoices: (resume: unknown) => resume,
  lineTargets: () => [],
  reorderPlans: () => [],
  summarizeChoices: () => ({}),
  tailorMeta: () => ({ jobTitle: "Cook", company: "Acme" }),
}));
vi.mock("../apply-kit", () => ({
  ApplyKit: ({ onWrite }: { onWrite: () => void }) => {
    ui.write = onWrite;
    return null;
  },
}));
vi.mock("../copy-panel", () => ({
  CopyBar: () => null,
  CopyPanel: ({ onUse }: { onUse: () => void }) => {
    ui.copy = onUse;
    return null;
  },
}));
vi.mock("./fit-panel", () => ({ FitPanel: () => null }));
vi.mock("../questions", () => ({ Questions: () => null }));
vi.mock("./tips", () => ({ Tips: () => null }));

const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  const kept = new Map<string, string>();
  const sessionStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  vi.stubGlobal("window", { sessionStorage, addEventListener: () => {} });
  ui.letter = Promise.withResolvers<SavedWriting>();
});

it("puts a letter on the copy made while it was being written", async () => {
  const source = emptyResume();
  useStudioStore.getState().addResume(source);
  const saved = {
    id: "r1",
    sourceId: source.id,
    job: { title: "Cook", company: "Acme", text: "We need a cook." },
    result: { job: {}, keywords: [], askUser: [], bulletOrder: [], notes: [], summary: "" },
  } as unknown as SavedResult;
  saveTailorResult(saved);
  renderToStaticMarkup(
    createElement(TailorResults, {
      source,
      saved,
      choices: { requirements: {}, reorder: {}, useSummary: true },
      screener: {} as never,
      onPatch: () => {},
    }),
  );

  ui.write();
  ui.copy();
  await settle();
  const copyId = loadResult(source.id)?.copyId ?? "";
  expect(copyId).not.toBe("");

  ui.letter.resolve({ text: "Dear Acme", warnings: [], demo: false });
  await settle();

  expect(useStudioStore.getState().resumes[copyId]?.tailor?.coverLetter).toBe("Dear Acme");
  expect(loadResult(source.id)).toMatchObject({
    copyId,
    letter: { text: "Dear Acme", savedId: "w1" },
  });
});
