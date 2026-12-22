import type { BillingHistoryResponse } from "@/features/billing/lib/history-types";
import { accountApi, postJson, request } from "@/lib/api/account";
import { REQUEST_ID_HEADER, RESUME_HEADER, type MeteredRun } from "@/lib/api/request-id";
import {
  listFromVersions,
  takeSeed,
  type NextApplications,
  type ResumeVersions,
  type SeedKey,
} from "@/lib/api/seeds";
import { readItem, removeItem, writeItem } from "@/lib/browser-storage";
import type {
  ExtensionConnectionResponse,
  ExtensionConnectResponse,
  SavedPostResponse,
  SavedPostsResponse,
} from "@/features/extension/lib/types";
import { JOBS_PREFETCH_HEADER } from "@/features/jobs/lib/match/prefetch-header";
import type { ImpressionBatchInput } from "@/features/jobs/lib/types";
import type { EmailUpdatesBody, EmailUpdatesResponse } from "@/features/notifications/lib/types";
import type { Resume } from "@/features/resume/lib/schema";
import type {
  KnownResumes,
  PutResumeOptions,
  PutResumeResult,
  ResumeList,
} from "@/features/resume/lib/sync/api-types";
import type {
  AccountSetupChange,
  AccountSetupResponse,
  SetupDefaults,
  SetupDefaultsResponse,
} from "@/features/onboarding/lib/types";
import type {
  CreateWritingBody,
  UpdateWritingBody,
  WritingResponse,
  WritingsResponse,
} from "@/features/letters/lib/schema";
import type {
  ApplicationResponse,
  ApplicationsResponse,
  ApplicationThreadResponse,
  BulkApplicationStatusBody,
  BulkApplicationsResponse,
  CheckResponse,
  CheckoutRequestBody,
  CreateApplicationBody,
  CreditActivityResponse,
  DraftRequestBody,
  DraftResponse,
  EmptyOk,
  FeedbackRequestBody,
  FixRequestBody,
  FixResponse,
  GoogleSignInResponse,
  ImportResponse,
  JobMatchesRequestBody,
  GuestJobsRequestBody,
  GuestJobsResponse,
  LookingForChoice,
  LookingForResponse,
  OccupationSearchResponse,
  JobMatchesResponse,
  CitySearchResponse,
  CompanyJobsResponse,
  JobMapResponse,
  JobPostResponse,
  JobRequestBody,
  MatchActionInput,
  JobResponse,
  LetterRequestBody,
  LetterResponse,
  RequestCodeResponse,
  SavedJobResponse,
  SavedJobsResponse,
  SummaryRequestBody,
  SummaryResponse,
  TailorRequestBody,
  TopupRequestBody,
  TailorResponse,
  TranscribeResponse,
  UpdateApplicationBody,
  UrlResponse,
  VerifyCodeResponse,
  WorkProfileBody,
  WorkProfileResponse,
} from "./types";

export { ApiClientError, isApiError, isBudgetReached } from "@/lib/api/account";

function seeded<T>(
  key: SeedKey,
  ask: () => Promise<T>,
  answer: (body: unknown) => T | null = (body) => body as T,
): Promise<T> {
  const seed = takeSeed(key);
  if (!seed) return ask();
  return seed.then((body) => (body === null ? null : answer(body)) ?? ask());
}

function withRun(init: RequestInit, run: MeteredRun): RequestInit {
  const headers = new Headers(init.headers);
  headers.set(REQUEST_ID_HEADER, run.id);
  if (run.resume) headers.set(RESUME_HEADER, "1");
  return { ...init, headers };
}

function shortHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

// The id stays in this tab until the answer lands, so asking again after a dropped connection never pays twice.
// Another input is another run, even if two hashes meet: the server keys a run by its id and its whole input.
async function paidOnce<T>(path: string, body: unknown): Promise<T> {
  const key = `otto-paid-run-v1:${path}:${shortHash(JSON.stringify(body))}`;
  const id = readItem(key, "session") ?? crypto.randomUUID();
  writeItem(key, id, "session");
  const answer = await request<T>(path, withRun(postJson(body), { id }));
  removeItem(key, "session");
  return answer;
}

function fileForm(file: Blob, filename?: string): FormData {
  const form = new FormData();
  if (filename) form.append("file", file, filename);
  else form.append("file", file);
  return form;
}

function clipForm(clip: Blob, seconds: number): FormData {
  const form = fileForm(clip, `speech.${/^\w+\/(\w+)/.exec(clip.type)?.[1] ?? "audio"}`);
  form.append("seconds", seconds.toFixed(1));
  return form;
}

export const api = {
  importFile: (file: File, { reader }: { reader?: "ai" } = {}) =>
    request<ImportResponse>(reader === "ai" ? "/api/import?reader=ai" : "/api/import", {
      method: "POST",
      body: fileForm(file),
    }),
  draft: (body: DraftRequestBody) => request<DraftResponse>("/api/draft", postJson(body)),
  checkFile: (file: Blob, filename: string) =>
    request<CheckResponse>("/api/check", { method: "POST", body: fileForm(file, filename) }),
  fix: (body: FixRequestBody) => paidOnce<FixResponse>("/api/fix", body),
  transcribe: (clip: Blob, seconds: number, signal?: AbortSignal) =>
    request<TranscribeResponse>("/api/transcribe", {
      method: "POST",
      body: clipForm(clip, seconds),
      signal,
    }),
  tailor: (body: TailorRequestBody, run: MeteredRun) =>
    request<TailorResponse>("/api/tailor", withRun(postJson(body), run)),
  letter: (body: LetterRequestBody) => paidOnce<LetterResponse>("/api/letter", body),
  writings: () =>
    seeded("writings", () => request<WritingsResponse>("/api/writings", { cache: "no-store" })),
  saveWriting: (body: CreateWritingBody) =>
    request<WritingResponse>("/api/writings", postJson(body)),
  editWriting: (id: string, body: UpdateWritingBody) =>
    request<WritingResponse>(`/api/writings/${encodeURIComponent(id)}`, postJson(body, "PATCH")),
  summary: (body: SummaryRequestBody) => paidOnce<SummaryResponse>("/api/summary", body),
  readJob: (body: JobRequestBody) => request<JobResponse>("/api/job", postJson(body)),
  jobMatches: (body: JobMatchesRequestBody, { prefetch = false }: { prefetch?: boolean } = {}) =>
    request<JobMatchesResponse>("/api/jobs/matches", {
      ...postJson(body),
      ...(prefetch
        ? { headers: { "content-type": "application/json", [JOBS_PREFETCH_HEADER]: "1" } }
        : {}),
    }),
  guestJobs: (body: GuestJobsRequestBody, signal?: AbortSignal) =>
    request<GuestJobsResponse>("/api/jobs/guest", { ...postJson(body), signal }),
  jobMap: (body: Omit<JobMatchesRequestBody, "view" | "page">, signal?: AbortSignal) =>
    request<JobMapResponse>("/api/jobs/map", { ...postJson(body), signal }),
  companyJobs: (name: string, signal?: AbortSignal) =>
    request<CompanyJobsResponse>(`/api/jobs/company?name=${encodeURIComponent(name)}`, {
      cache: "no-store",
      signal,
    }),
  searchCities: (query: string, signal?: AbortSignal) =>
    request<CitySearchResponse>(`/api/jobs/cities?q=${encodeURIComponent(query)}`, { signal }),
  jobPost: (id: string, signal?: AbortSignal) =>
    request<JobPostResponse>(`/api/jobs/${encodeURIComponent(id)}`, { cache: "no-store", signal }),
  savedJobs: () =>
    seeded("savedJobs", () => request<SavedJobsResponse>("/api/jobs/saved", { cache: "no-store" })),
  savedPosts: () =>
    seeded("savedPosts", () =>
      request<SavedPostsResponse>("/api/saved-posts", { cache: "no-store" }),
    ),
  savedPost: (id: string) =>
    request<SavedPostResponse>(`/api/saved-posts/${encodeURIComponent(id)}`, { cache: "no-store" }),
  removeSavedPost: (id: string, { keepalive = false }: { keepalive?: boolean } = {}) =>
    request<{ ok: true; removed: boolean }>(`/api/saved-posts/${encodeURIComponent(id)}`, {
      method: "DELETE",
      keepalive,
    }),
  extensionConnection: (signal?: AbortSignal) =>
    seeded("extension", () =>
      request<ExtensionConnectionResponse>("/api/account/extension", { cache: "no-store", signal }),
    ),
  connectExtension: () => request<ExtensionConnectResponse>("/api/account/extension", postJson({})),
  disconnectExtension: () =>
    request<{ ok: true; revoked: number }>("/api/account/extension", { method: "DELETE" }),
  saveJob: (id: string) =>
    request<SavedJobResponse>(`/api/jobs/saved/${encodeURIComponent(id)}`, { method: "PUT" }),
  unsaveJob: (id: string) =>
    request<SavedJobResponse>(`/api/jobs/saved/${encodeURIComponent(id)}`, { method: "DELETE" }),
  saveLookingFor: (body: LookingForChoice) =>
    request<LookingForResponse>("/api/jobs/looking-for", postJson(body, "PUT")),
  searchOccupations: (query: string, signal?: AbortSignal) =>
    request<OccupationSearchResponse>(`/api/jobs/occupations?q=${encodeURIComponent(query)}`, {
      signal,
    }),
  jobEvent: (body: MatchActionInput) =>
    request<EmptyOk>("/api/jobs/events", { ...postJson(body), keepalive: true }),
  jobImpressions: (body: ImpressionBatchInput) =>
    request<EmptyOk>("/api/jobs/events", { ...postJson(body), keepalive: true }),
  me: accountApi.me,
  requestCode: (email: string) =>
    request<RequestCodeResponse>("/api/auth/request-code", postJson({ email })),
  verifyCode: (email: string, code: string) =>
    request<VerifyCodeResponse>("/api/auth/verify", postJson({ email, code })),
  googleSignIn: (next: string) =>
    request<GoogleSignInResponse>("/api/auth/google", postJson({ next })),
  logout: () => request<EmptyOk>("/api/auth/logout", { method: "POST" }),
  listResumes: (known?: KnownResumes) =>
    known
      ? seeded(
          "resumeVersions",
          () => request<ResumeList>("/api/resumes", postJson({ known })),
          (versions) => listFromVersions(versions as ResumeVersions, known),
        )
      : request<ResumeList>("/api/resumes", { cache: "no-store" }),
  putResume: (resume: Resume, { base, keepalive = false }: PutResumeOptions = {}) =>
    request<PutResumeResult>(
      `/api/resumes/${encodeURIComponent(resume.id)}${base === undefined ? "" : `?base=${base}`}`,
      { ...postJson(resume, "PUT"), keepalive },
    ),
  deleteResume: (id: string) =>
    request<EmptyOk>(`/api/resumes/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listApplications: (cursor: string | null = null) =>
    cursor === null
      ? seeded("applications", () =>
          request<ApplicationsResponse>("/api/applications", { cache: "no-store" }),
        )
      : seeded(
          "applicationsNext",
          () =>
            request<ApplicationsResponse>(
              `/api/applications?cursor=${encodeURIComponent(cursor)}`,
              { cache: "no-store" },
            ),
          (body) => {
            const next = body as NextApplications;
            return next.cursor === cursor ? next.page : null;
          },
        ),
  applicationThread: (id: string) =>
    seeded(
      "applicationThread",
      () =>
        request<ApplicationThreadResponse>(`/api/applications/${encodeURIComponent(id)}`, {
          cache: "no-store",
        }),
      (body) => {
        const one = body as ApplicationThreadResponse;
        return one.thread.application.id === id ? one : null;
      },
    ),
  createApplication: (body: CreateApplicationBody) =>
    request<ApplicationResponse>("/api/applications", postJson(body)),
  updateApplication: (id: string, body: UpdateApplicationBody) =>
    request<ApplicationResponse>(
      `/api/applications/${encodeURIComponent(id)}`,
      postJson(body, "PATCH"),
    ),
  setApplicationsStatus: (body: BulkApplicationStatusBody) =>
    request<BulkApplicationsResponse>("/api/applications", postJson(body, "PATCH")),
  deleteApplication: (id: string, { keepalive = false }: { keepalive?: boolean } = {}) =>
    request<EmptyOk>(`/api/applications/${encodeURIComponent(id)}`, {
      method: "DELETE",
      keepalive,
    }),
  checkout: (
    plan: CheckoutRequestBody["plan"] = "pro",
    interval: CheckoutRequestBody["interval"] = "month",
    next?: string | null,
    firstMonth = false,
  ) =>
    request<UrlResponse>(
      "/api/billing/checkout",
      postJson({
        plan,
        interval,
        ...(firstMonth ? { firstMonth } : {}),
        ...(next ? { next } : {}),
      } satisfies CheckoutRequestBody),
    ),
  feedback: (body: FeedbackRequestBody) => request<EmptyOk>("/api/feedback", postJson(body)),
  portal: () => request<UrlResponse>("/api/billing/portal", { method: "POST" }),
  topup: (body: TopupRequestBody) => request<UrlResponse>("/api/billing/topup", postJson(body)),
  credit: () => request<CreditActivityResponse>("/api/billing/credit", { cache: "no-store" }),
  billingHistory: () =>
    request<BillingHistoryResponse>("/api/billing/history", { cache: "no-store" }),
  deleteAccount: () => request<EmptyOk>("/api/account", { method: "DELETE" }),
  workProfile: () =>
    seeded("workProfile", () =>
      request<WorkProfileResponse>("/api/profile", { cache: "no-store" }),
    ),
  saveWorkProfile: (body: WorkProfileBody) =>
    request<WorkProfileResponse>("/api/profile", postJson(body, "PUT")),
  accountSetup: () =>
    seeded("accountSetup", () =>
      request<AccountSetupResponse>("/api/setup", { cache: "no-store" }),
    ),
  saveAccountSetup: (body: AccountSetupChange) =>
    request<AccountSetupResponse>("/api/setup", postJson(body, "PUT")),
  saveSetupDefaults: (body: SetupDefaults) =>
    request<SetupDefaultsResponse>("/api/setup/defaults", postJson(body)),
  emailUpdates: () =>
    seeded("emailUpdates", () =>
      request<EmailUpdatesResponse>("/api/notifications/updates", { cache: "no-store" }),
    ),
  saveEmailUpdates: (body: EmailUpdatesBody) =>
    request<EmailUpdatesResponse>("/api/notifications/updates", postJson(body, "PUT")),
};
