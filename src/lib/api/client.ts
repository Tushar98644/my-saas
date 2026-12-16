import type { BillingHistoryResponse } from "@/lib/billing/history-types";
import type { JobAlertsResponse, NewJobAlert } from "@/lib/job-feed/alert-types";
import { accountApi, postJson, request } from "@/lib/api/account";
import { REQUEST_ID_HEADER, RESUME_HEADER, type MeteredRun } from "@/lib/api/request-id";
import {
  listFromVersions,
  takeSeed,
  type NextApplications,
  type ResumeVersions,
  type SeedKey,
} from "@/lib/api/seeds";
import type {
  ExtensionConnectionResponse,
  ExtensionConnectResponse,
  SavedPostResponse,
  SavedPostsResponse,
} from "@/lib/extension/types";
import type { GitHubConnectionResponse } from "@/lib/github/connect";
import type {
  EmailTrackingAction,
  EmailTrackingResponse,
  HandleCheckResponse,
  UndoEmailResponse,
} from "@/lib/inbound/types";
import type { InterviewOutcomeBody, InterviewOutcomeResponse } from "@/lib/interviews/types";
import { JOBS_PREFETCH_HEADER } from "@/lib/job-feed/prefetch-header";
import type { ImpressionBatchInput } from "@/lib/job-feed/types";
import type {
  GitHubConnectBody,
  GitHubDraftBody,
  GitHubDraftResponse,
  GitHubLookupBody,
  GitHubLookupResponse,
} from "@/lib/github/types";
import type {
  EmailUpdatesBody,
  EmailUpdatesResponse,
  FollowUpActionResponse,
  MarkNotificationsReadBody,
  MarkNotificationsReadResponse,
  NotificationsResponse,
  ReminderSettingsBody,
  ReminderSettingsResponse,
  SessionFollowUpActionBody,
} from "@/lib/notifications/types";
import type { PointsResponse } from "@/lib/points/types";
import type { RecapIndexResponse, RecapResponse, RecapSeenResponse } from "@/lib/recap/types";
import type { EnsureRecapBody, RecapSeenBody } from "@/lib/recap/validation";
import type { Resume } from "@/lib/resume/schema";
import type {
  KnownResumes,
  PutResumeOptions,
  PutResumeResult,
  ResumeList,
} from "@/lib/sync/api-types";
import type {
  AccountSetupChange,
  AccountSetupResponse,
  SetupDefaults,
  SetupDefaultsResponse,
} from "@/lib/setup/types";
import type {
  CreateShareBody,
  ShareResponse,
  SharesResponse,
  UpdateShareBody,
} from "@/lib/share/types";
import type {
  CreateWritingBody,
  OutreachLookup,
  OutreachWritingResponse,
  UpdateWritingBody,
  WritingResponse,
  WritingsResponse,
} from "@/lib/writings/schema";
import type { WritingStyleBody, WritingStyleResponse } from "@/lib/writing-style/schema";
import type {
  AnswerRequestBody,
  AnswerResponse,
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
  OutreachRequestBody,
  OutreachResponse,
  PromoResponse,
  ReferralSummaryResponse,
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
  fix: (body: FixRequestBody) => request<FixResponse>("/api/fix", postJson(body)),
  transcribe: (clip: Blob, seconds: number, signal?: AbortSignal) =>
    request<TranscribeResponse>("/api/transcribe", {
      method: "POST",
      body: clipForm(clip, seconds),
      signal,
    }),
  tailor: (body: TailorRequestBody, run: MeteredRun) =>
    request<TailorResponse>("/api/tailor", withRun(postJson(body), run)),
  letter: (body: LetterRequestBody) => request<LetterResponse>("/api/letter", postJson(body)),
  answer: (body: AnswerRequestBody) => request<AnswerResponse>("/api/answer", postJson(body)),
  outreach: (body: OutreachRequestBody) =>
    request<OutreachResponse>("/api/outreach", postJson(body)),
  writings: () =>
    seeded("writings", () => request<WritingsResponse>("/api/writings", { cache: "no-store" })),
  saveWriting: (body: CreateWritingBody) =>
    request<WritingResponse>("/api/writings", postJson(body)),
  editWriting: (id: string, body: UpdateWritingBody) =>
    request<WritingResponse>(`/api/writings/${encodeURIComponent(id)}`, postJson(body, "PATCH")),
  deleteWriting: (id: string, { keepalive = false }: { keepalive?: boolean } = {}) =>
    request<EmptyOk>(`/api/writings/${encodeURIComponent(id)}`, { method: "DELETE", keepalive }),
  outreachWriting: (lookup: OutreachLookup) =>
    request<OutreachWritingResponse>(`/api/writings/outreach?${new URLSearchParams(lookup)}`, {
      cache: "no-store",
    }),
  summary: (body: SummaryRequestBody) => request<SummaryResponse>("/api/summary", postJson(body)),
  readJob: (body: JobRequestBody) => request<JobResponse>("/api/job", postJson(body)),
  jobMatches: (body: JobMatchesRequestBody, { prefetch = false }: { prefetch?: boolean } = {}) =>
    request<JobMatchesResponse>("/api/jobs/matches", {
      ...postJson(body),
      ...(prefetch
        ? { headers: { "content-type": "application/json", [JOBS_PREFETCH_HEADER]: "1" } }
        : {}),
    }),
  jobMap: (body: Omit<JobMatchesRequestBody, "view" | "page">, signal?: AbortSignal) =>
    request<JobMapResponse>("/api/jobs/map", { ...postJson(body), signal }),
  companyJobs: (name: string, signal?: AbortSignal) =>
    request<CompanyJobsResponse>(`/api/jobs/company?name=${encodeURIComponent(name)}`, {
      cache: "no-store",
      signal,
    }),
  jobAlerts: () => request<JobAlertsResponse>("/api/jobs/alerts", { cache: "no-store" }),
  addJobAlert: (body: NewJobAlert) =>
    request<JobAlertsResponse>("/api/jobs/alerts", postJson(body)),
  removeJobAlert: (id: string) =>
    request<JobAlertsResponse>(`/api/jobs/alerts/${encodeURIComponent(id)}`, { method: "DELETE" }),
  searchCities: (query: string, signal?: AbortSignal) =>
    request<CitySearchResponse>(`/api/jobs/cities?q=${encodeURIComponent(query)}`, { signal }),
  jobPost: (id: string) =>
    request<JobPostResponse>(`/api/jobs/${encodeURIComponent(id)}`, { cache: "no-store" }),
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
  extensionConnection: () =>
    request<ExtensionConnectionResponse>("/api/account/extension", { cache: "no-store" }),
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
  points: () => request<PointsResponse>("/api/points"),
  likeJob: (jobId: string) =>
    request<EmptyOk>("/api/points", { ...postJson({ kind: "like", jobId }), keepalive: true }),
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
    request<ApplicationThreadResponse>(`/api/applications/${encodeURIComponent(id)}`, {
      cache: "no-store",
    }),
  createApplication: (body: CreateApplicationBody) =>
    request<ApplicationResponse>("/api/applications", postJson(body)),
  emailTracking: () =>
    seeded("emailTracking", () =>
      request<EmailTrackingResponse>("/api/email-tracking", { cache: "no-store" }),
    ),
  emailTrackingAction: (body: EmailTrackingAction) =>
    request<EmailTrackingResponse>("/api/email-tracking", postJson(body)),
  checkEmailHandle: (handle: string, signal?: AbortSignal) =>
    request<HandleCheckResponse>(`/api/email-tracking/handle?h=${encodeURIComponent(handle)}`, {
      cache: "no-store",
      signal,
    }),
  stopEmailTracking: () =>
    request<EmailTrackingResponse>("/api/email-tracking", { method: "DELETE" }),
  changeFromEmail: (id: string, action: "undo" | "apply") =>
    request<UndoEmailResponse>(
      `/api/email-tracking/${encodeURIComponent(id)}`,
      postJson({ action }, "PATCH"),
    ),
  dismissEmail: (id: string) =>
    request<UndoEmailResponse>(`/api/email-tracking/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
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
  ) =>
    request<UrlResponse>(
      "/api/billing/checkout",
      postJson({ plan, interval, ...(next ? { next } : {}) } satisfies CheckoutRequestBody),
    ),
  feedback: (body: FeedbackRequestBody) => request<EmptyOk>("/api/feedback", postJson(body)),
  referrals: () => request<ReferralSummaryResponse>("/api/referrals", { cache: "no-store" }),
  claimReferral: accountApi.claimReferral,
  promo: (code: string) =>
    request<PromoResponse>(`/api/billing/promo?code=${encodeURIComponent(code)}`),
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
  githubConnection: () =>
    seeded("githubConnection", () =>
      request<GitHubConnectionResponse>("/api/github/connection", { cache: "no-store" }),
    ),
  connectGitHub: (body: GitHubConnectBody) =>
    request<UrlResponse>("/api/github/connection", postJson(body)),
  disconnectGitHub: () =>
    request<GitHubConnectionResponse>("/api/github/connection", { method: "DELETE" }),
  githubLookup: (body: GitHubLookupBody) =>
    request<GitHubLookupResponse>("/api/github/lookup", postJson(body)),
  githubDraft: (body: GitHubDraftBody) =>
    request<GitHubDraftResponse>("/api/github/draft", postJson(body)),
  notifications: () =>
    seeded("notifications", () =>
      request<NotificationsResponse>("/api/notifications", { cache: "no-store" }),
    ),
  markNotificationsRead: (body: MarkNotificationsReadBody) =>
    request<MarkNotificationsReadResponse>("/api/notifications", postJson(body, "PATCH")),
  followUpAction: (body: SessionFollowUpActionBody) =>
    request<FollowUpActionResponse>("/api/notifications/follow-up", postJson(body)),
  ensureRecap: (body: EnsureRecapBody) => request<RecapIndexResponse>("/api/recap", postJson(body)),
  markRecapSeen: (body: RecapSeenBody) =>
    request<RecapSeenResponse>("/api/recap", postJson(body, "PATCH")),
  recap: (week: string) =>
    request<RecapResponse>(`/api/recap/${encodeURIComponent(week)}`, { cache: "no-store" }),
  accountSetup: () =>
    seeded("accountSetup", () =>
      request<AccountSetupResponse>("/api/setup", { cache: "no-store" }),
    ),
  saveAccountSetup: (body: AccountSetupChange) =>
    request<AccountSetupResponse>("/api/setup", postJson(body, "PUT")),
  saveSetupDefaults: (body: SetupDefaults) =>
    request<SetupDefaultsResponse>("/api/setup/defaults", postJson(body)),
  writingStyle: () => request<WritingStyleResponse>("/api/writing-style", { cache: "no-store" }),
  saveWritingStyle: (body: WritingStyleBody) =>
    request<WritingStyleResponse>("/api/writing-style", postJson(body, "PUT")),
  reminderSettings: () =>
    seeded("reminderSettings", () =>
      request<ReminderSettingsResponse>("/api/notifications/settings", { cache: "no-store" }),
    ),
  saveReminderSettings: (body: ReminderSettingsBody) =>
    request<ReminderSettingsResponse>("/api/notifications/settings", postJson(body, "PUT")),
  emailUpdates: () =>
    request<EmailUpdatesResponse>("/api/notifications/updates", { cache: "no-store" }),
  saveEmailUpdates: (body: EmailUpdatesBody) =>
    request<EmailUpdatesResponse>("/api/notifications/updates", postJson(body, "PUT")),
  interviewOutcome: (id: string, body: InterviewOutcomeBody) =>
    request<InterviewOutcomeResponse>(
      `/api/applications/${encodeURIComponent(id)}/outcome`,
      postJson(body),
    ),
  shares: () =>
    seeded("shares", () => request<SharesResponse>("/api/share", { cache: "no-store" })),
  share: (body: CreateShareBody) => request<ShareResponse>("/api/share", postJson(body)),
  updateShare: (id: string, body: UpdateShareBody) =>
    request<ShareResponse>(`/api/share/${encodeURIComponent(id)}`, postJson(body, "PATCH")),
  revokeShare: (id: string, { keepalive = false }: { keepalive?: boolean } = {}) =>
    request<EmptyOk>(`/api/share/${encodeURIComponent(id)}`, { method: "DELETE", keepalive }),
};
