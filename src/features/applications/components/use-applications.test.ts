import { expect, it, vi } from "vitest";
import type { Application, CreateApplicationBody } from "@/lib/api/types";
import { api } from "@/lib/api/client";
import { getQueryClient } from "@/lib/queries/client";
import { queryKeys } from "@/lib/queries/keys";
import { deleteWithUndo } from "./undo";
import { addApplication, changeApplication } from "./use-applications";

const kept = vi.hoisted(() => {
  // Before the imports: the query client asks for a window as it loads.
  vi.stubGlobal("window", new EventTarget());
  return new Set<string>();
});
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
      updateApplication: vi.fn(),
      deleteApplication: vi.fn(async (id: string) => void kept.delete(id)),
    },
  };
});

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

it("shows an edit at once, puts it back when refused, and never brings back a row whose add was refused", async () => {
  const key = queryKeys.applications("u1");
  const rows = () => getQueryClient().getQueryData<Application[]>(key) ?? [];
  getQueryClient().setQueryData(key, []);
  const offline = new Error("offline");
  vi.mocked(api.updateApplication).mockRejectedValue(offline);

  kept.clear();
  await log("Acme");
  const edit = changeApplication(rows()[0]!, { notes: "Call Ana" });
  expect(rows()[0]?.notes).toBe("Call Ana");
  await expect(edit).rejects.toBe(offline);
  expect(rows()[0]?.notes).toBeUndefined();

  getQueryClient().setQueryData(key, []);
  vi.mocked(api.createApplication).mockRejectedValueOnce(offline);
  const add = log("Globex");
  const early = changeApplication(rows()[0]!, { notes: "Too early" });
  await expect(add).rejects.toBe(offline);
  await expect(early).rejects.toBe(offline);
  expect(rows()).toEqual([]);
});
