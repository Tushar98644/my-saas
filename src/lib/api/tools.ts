import type { JobPostCheckResponse } from "@/features/jobs/lib/facts/post-check-types";
import { ApiClientError, isApiError, postJson, request } from "./account";
import { HUMAN_HEADER } from "./request-id";
import type {
  CheckResponse,
  GuestJobsRequestBody,
  GuestJobsResponse,
  ImportResponse,
  JobRequestBody,
  JobResponse,
  RequestCodeResponse,
} from "./types";

// Apart from ./client: pages that ask none of these would carry the dialog's styles.
async function askTool<T>(path: string, init: RequestInit): Promise<T> {
  try {
    return await request<T>(path, init);
  } catch (error) {
    if (!isApiError(error) || !error.check) throw error;
    const { check, message, status } = error;
    const proof = await import("@/features/human-check/components/human-check")
      .then(({ passCheck }) => passCheck(check))
      .catch(() => null);
    const refused = new ApiClientError("rate_limited", message, status, "busy");
    if (proof === null) throw refused;
    const headers = new Headers(init.headers);
    headers.set(HUMAN_HEADER, proof);
    return request<T>(path, { ...init, headers }).catch((again: unknown) => {
      throw isApiError(again, "human_check") ? refused : again;
    });
  }
}

function fileForm(file: Blob, filename?: string): RequestInit {
  const body = new FormData();
  if (filename) body.append("file", file, filename);
  else body.append("file", file);
  return { method: "POST", body };
}

export const tools = {
  importFile: (file: File, { reader }: { reader?: "ai" } = {}) =>
    askTool<ImportResponse>(
      reader === "ai" ? "/api/import?reader=ai" : "/api/import",
      fileForm(file),
    ),
  checkFile: (file: Blob, filename: string) =>
    askTool<CheckResponse>("/api/check", fileForm(file, filename)),
  readJob: (body: JobRequestBody) => askTool<JobResponse>("/api/job", postJson(body)),
  guestJobs: (body: GuestJobsRequestBody) =>
    askTool<GuestJobsResponse>("/api/jobs/guest", postJson(body)),
  checkPost: (body: object) =>
    askTool<JobPostCheckResponse>("/api/job-post-checker", postJson(body)),
  requestCode: (email: string) =>
    askTool<RequestCodeResponse>("/api/auth/request-code", postJson({ email })),
};
