import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "@/components/ui/toast";
import { emptyResume, type Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { api } from "@/lib/api/client";
import { noteReadWell, rereadableFile } from "../import-notes";
import { RereadNote } from "./reread-note";

const button = vi.hoisted(() => ({ press: () => {} }));

vi.mock("@/i18n/client", async () => {
  const studio = (await import("@/data/texts/en/studio.json")).default;
  return { useMessages: () => studio };
});
vi.mock("@/features/account/components/upgrade/pro-tools", () => ({ useProTools: () => true }));
vi.mock("@/components/ui/toast", () => ({ toast: vi.fn() }));
vi.mock("@/components/ui/button", () => ({
  Button: ({ onClick }: { onClick: () => void }) => {
    button.press = onClick;
    return null;
  },
}));
vi.mock("@/lib/api/client", () => ({ api: { importFile: vi.fn() }, isApiError: () => false }));

const store = () => useStudioStore.getState();
const settle = () => new Promise((resolve) => setTimeout(resolve));
const withSummary = (resume: Resume, summary: string): Resume => ({ ...resume, summary });

let resume: Resume;
let answer: PromiseWithResolvers<never>;

beforeEach(() => {
  store().clearAll();
  vi.mocked(toast).mockClear();
  resume = withSummary(emptyResume(), "First read");
  store().addResume(resume);
  noteReadWell(resume.id, new File(["x"], "cv.pdf"));
  answer = Promise.withResolvers<never>();
  vi.mocked(api.importFile).mockReturnValue(answer.promise);
  renderToStaticMarkup(createElement(RereadNote, { resumeId: resume.id }));
  button.press();
});

async function land() {
  const read = withSummary(emptyResume(), "Second read");
  answer.resolve({ resume: read, usedAI: true, basicReader: false } as never);
  await settle();
}

describe("reading a file again", () => {
  it("replaces the first read when nothing was edited", async () => {
    await land();
    expect(store().resumes[resume.id]?.summary).toBe("Second read");
    expect(store().versions[resume.id]).toBeUndefined();
  });

  it("keeps edits made meanwhile and puts the read in Versions", async () => {
    store().updateResume(resume.id, (current) => withSummary(current, "My edit"));
    await land();

    expect(store().resumes[resume.id]?.summary).toBe("My edit");
    const [version] = store().versions[resume.id] ?? [];
    expect(version?.resume).toMatchObject({ id: resume.id, summary: "Second read" });
    expect(toast).toHaveBeenCalledWith({
      title: "Version saved",
      description: "Otto re-read your file",
      variant: "success",
    });
    expect(rereadableFile(resume.id)).toBeNull();
  });
});
