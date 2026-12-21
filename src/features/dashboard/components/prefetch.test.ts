import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/features/auth/lib/types";
import { emptyWorkProfile } from "@/features/eligibility/lib/profile";
import { createSampleResume } from "@/features/resume/lib/sample";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { WAIT_FOR_IMPORT } from "@/lib/timing-testing";

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  isServer: false,
}));
const api = vi.hoisted(() => ({
  listApplications: vi.fn(async () => ({ ok: true, applications: [], nextCursor: null })),
  savedJobs: vi.fn(async () => ({ ok: true, jobs: [] })),
  savedPosts: vi.fn(async () => ({ ok: true, posts: [] })),
  writings: vi.fn(async () => ({ ok: true, writings: [], total: 0 })),
  workProfile: vi.fn(async () => ({
    ok: true,
    profile: emptyWorkProfile(),
    updatedAt: null,
    lookingFor: null,
  })),
  jobMatches: vi.fn(async () => ({ ok: true, jobs: [], requestId: null, resumeHash: null })),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  api,
}));
vi.mock("@/features/account/components/use-me", () => ({
  signedInUserId: () => "ada",
  subscribeToMe: () => () => {},
}));

const { getQueryClient } = await import("@/lib/queries/client");
const { prefetchPageData } = await import("./prefetch");

const user = (plan: SessionUser["plan"]) =>
  ({ id: "ada", email: "ada@example.com", plan }) as SessionUser;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  getQueryClient().clear();
  vi.clearAllMocks();
  useStudioStore.getState().clearAll();
});

describe("prefetchPageData", () => {
  it("asks for a page's data once, and not again while it's fresh", async () => {
    prefetchPageData("/dashboard/applications", user("pro"));
    await settle();
    for (const call of [api.listApplications, api.savedJobs, api.writings, api.savedPosts]) {
      expect(call).toHaveBeenCalledTimes(1);
    }

    prefetchPageData("/dashboard/applications", user("pro"));
    await settle();
    expect(api.listApplications).toHaveBeenCalledTimes(1);
    expect(api.writings).toHaveBeenCalledTimes(1);
  });

  it("leaves out pages with nothing to load", async () => {
    prefetchPageData("/dashboard/trash", user("free"));
    prefetchPageData("/dashboard/account", user("pro"));
    await settle();
    for (const call of Object.values(api)) expect(call).not.toHaveBeenCalled();
  });

  it("does nothing before the account is known", async () => {
    prefetchPageData("/dashboard/applications", null);
    await settle();
    expect(api.listApplications).not.toHaveBeenCalled();
    prefetchPageData("/dashboard/applications", user("pro"));
    await settle();
    expect(api.listApplications).toHaveBeenCalledTimes(1);
  });

  it("asks for the saved jobs with Resumes only where the plan has them", async () => {
    prefetchPageData("/dashboard/resumes", user("free"));
    await settle();
    expect(api.listApplications).toHaveBeenCalledTimes(1);
    expect(api.savedJobs).not.toHaveBeenCalled();
    prefetchPageData("/dashboard/resumes", user("pro"));
    await settle();
    expect(api.savedJobs).toHaveBeenCalledTimes(1);
    expect(api.writings).not.toHaveBeenCalled();
  });

  it("asks for Jobs' matches as a prefetch once the work profile is in, not after applications", async () => {
    api.listApplications.mockImplementationOnce(() => new Promise<never>(() => {}));
    useStudioStore.getState().addResume(createSampleResume(Date.now()));
    prefetchPageData("/dashboard/jobs", user("pro"));
    await vi.waitFor(() => expect(api.jobMatches).toHaveBeenCalledTimes(1), WAIT_FOR_IMPORT);
    expect(api.jobMatches.mock.calls[0]?.at(-1)).toEqual({ prefetch: true });
    expect(api.workProfile).toHaveBeenCalledTimes(1);
    expect(api.listApplications).toHaveBeenCalledTimes(1);
  });
});
