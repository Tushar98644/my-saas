import { expect, it, vi } from "vitest";
import type { CreateApplicationBody } from "@/lib/api/types";
import { api } from "@/lib/api/client";
import { deleteWithUndo } from "./undo";
import { addApplication } from "./use-applications";

const kept = vi.hoisted(() => new Set<string>());
vi.mock("@/lib/api/client", async () => {
  const { ApiClientError, isApiError } = await import("@/lib/api/account");
  return {
    isApiError,
    api: {
      createApplication: vi.fn(async (body: CreateApplicationBody) => {
        if (kept.size > 0) throw new ApiClientError("limit_reached", "Full.", 429);
        kept.add(body.id!);
        return { ok: true, application: { ...body, jobId: null } };
      }),
      deleteApplication: vi.fn(async (id: string) => void kept.delete(id)),
    },
  };
});
vi.stubGlobal("window", new EventTarget());

const log = (company: string) => addApplication({ company, appliedAt: 1 });

it("sends a delete still waiting for its Undo when the plan is full, then logs the application", async () => {
  const first = await log("Acme");
  deleteWithUndo(first, { title: "Deleted", cantDelete: "Not deleted" });
  expect(api.deleteApplication).not.toHaveBeenCalled();
  const second = await log("Globex");
  expect(vi.mocked(api.deleteApplication).mock.calls).toEqual([[first.id, { keepalive: false }]]);
  expect([...kept]).toEqual([second.id]);

  vi.mocked(api.createApplication).mockClear();
  await expect(log("Initech")).rejects.toMatchObject({ code: "limit_reached" });
  expect(api.createApplication).toHaveBeenCalledOnce();
  expect(api.deleteApplication).toHaveBeenCalledOnce();
});
