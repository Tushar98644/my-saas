import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import { isApiError, type ApiClientError } from "@/lib/api/account";

export type FileCheck =
  | { ok: true; report: RecruiterReport }
  | { ok: false; code: ApiClientError["code"] | null; message: string | null };

// The check route reads the file the way hiring software does and keeps nothing; it's rate-limited per device.
export async function checkResumeFile(file: File): Promise<FileCheck> {
  const { tools } = await import("@/lib/api/tools");
  try {
    const { report } = await tools.checkFile(file, file.name);
    return { ok: true, report };
  } catch (error) {
    return isApiError(error)
      ? { ok: false, code: error.code, message: error.message }
      : { ok: false, code: null, message: null };
  }
}
