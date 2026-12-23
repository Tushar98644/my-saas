import { expect, it } from "vitest";
import type { Application } from "@/features/applications/lib/schema";
import type { SavedPost } from "@/features/extension/lib/types";
import type { SavedJob } from "@/features/jobs/lib/types";
import type { CopyRef } from "@/features/resume/lib/sync/api-types";
import { toApplyItems } from "./board";

it("shows a job saved on Otto and from the extension once on Free, whose jobs come without their link", () => {
  const url = "https://jobs.example.com/1";
  const post = { id: "p", url, jobId: "j", savedAt: 1 } as SavedPost;
  const job = { id: "j", url: "", savedAt: 2 } as SavedJob;
  // Tailored from the post, so it knows the job by its link alone.
  const copy = { id: "r", updatedAt: 1, tailor: { jobUrl: url } } as unknown as CopyRef;
  const items = toApplyItems([job], [copy], [], [post]);
  expect(items.map((item) => [item.key, item.copy?.id])).toEqual([["job:j", "r"]]);

  const logged = { id: "a", jobId: "j", jobUrl: "", resumeId: null } as Application;
  expect(toApplyItems([], [], [logged], [post])).toEqual([]);
  // Neither saved nor logged on Otto any more: the post is back.
  expect(toApplyItems([], [], [], [post]).map((item) => item.key)).toEqual(["post:p"]);
});
