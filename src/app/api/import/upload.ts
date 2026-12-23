import { UPLOAD_LIMITS, type FreeTool } from "@/config/plans";
import { fail } from "@/lib/api/respond";
import type { ApiErrorCode } from "@/lib/api/types";
import { rejectCrossSite } from "@/features/auth/lib/route-guards";
import { runRecruiterChecks } from "@/features/resume/lib/checks/recruiter";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import { readBody } from "@/lib/http";
import { log } from "@/lib/log";
import { extractDocument, ParseError, type Extraction } from "@/features/resume/lib/parse";
import type { ParseErrorCode } from "@/features/resume/lib/parse/types";
import { limitTool, type ReadBeside } from "@/lib/api/limits";

const MAX_MB = Math.round(UPLOAD_LIMITS.maxBytes / (1024 * 1024));
// Room for the multipart boundary and part headers around a file right at the size limit.
const MAX_BODY_BYTES = UPLOAD_LIMITS.maxBytes + 64 * 1024;

const NO_FILE = "Choose a PDF or Word (.docx) file to upload.";
const TOO_LARGE = `That file is over ${MAX_MB} MB. Try a smaller copy.`;

const PARSE_FAILURES: Record<
  ParseErrorCode,
  { code: ApiErrorCode; status: number; message?: string }
> = {
  unsupported_type: { code: "unsupported_type", status: 415 },
  too_large: { code: "too_large", status: 413 },
  too_many_pages: {
    code: "parse_failed",
    status: 422,
    message: `That file has more than ${UPLOAD_LIMITS.maxPages} pages. Most resumes are 1-2 pages.`,
  },
  encrypted: { code: "parse_failed", status: 422 },
  empty_file: { code: "parse_failed", status: 422 },
  corrupt: { code: "parse_failed", status: 422 },
};

type UploadKind = Extract<FreeTool, "import" | "check">;

export type CheckedUpload = {
  extraction: Extraction;
  report: RecruiterReport;
  bytes: number;
  startedAt: number;
};

export async function checkUpload(
  req: Request,
  kind: UploadKind,
  beside?: ReadBeside,
): Promise<CheckedUpload | Response> {
  const startedAt = Date.now();
  // Multipart needs no preflight, so another site could otherwise spend our parsing and AI.
  const crossSite = rejectCrossSite(req);
  if (crossSite) {
    log.warn(`${kind}.cross_site`);
    return crossSite;
  }
  // Counted before the file is read: reading 4 MB is the work a refusal saves.
  const refused = refuseByHeaders(req) ?? (await limitTool(req, kind, { beside }));
  if (refused) return refused;
  const file = await readUpload(req);
  if (file instanceof Response) return file;

  let extraction: Extraction;
  try {
    extraction = await extractDocument(new Uint8Array(await file.arrayBuffer()), file.name);
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    log.info(`${kind}.parse_failed`, { code: error.code, bytes: file.size });
    const { code, status, message = error.message } = PARSE_FAILURES[error.code];
    return fail(code, message, status);
  }
  const report = runRecruiterChecks(extraction, startedAt);
  return { extraction, report, bytes: file.size, startedAt };
}

function refuseByHeaders(req: Request): Response | null {
  if (!/^multipart\/form-data\b/i.test(req.headers.get("content-type") ?? ""))
    return fail("bad_request", NO_FILE, 400);
  return Number(req.headers.get("content-length")) > MAX_BODY_BYTES
    ? fail("too_large", TOO_LARGE, 413)
    : null;
}

async function readUpload(req: Request): Promise<File | Response> {
  const type = req.headers.get("content-type") ?? "";
  const body = await readBody(req, MAX_BODY_BYTES);
  if (!body.ok) {
    return body.reason === "too_large"
      ? fail("too_large", TOO_LARGE, 413)
      : fail("bad_request", "The upload didn't come through. Please try again.", 400);
  }

  let form: FormData;
  try {
    form = await new Response(body.bytes, { headers: { "content-type": type } }).formData();
  } catch {
    return fail("bad_request", NO_FILE, 400);
  }
  const file = form.get("file");
  if (file === null || typeof file === "string") return fail("bad_request", NO_FILE, 400);
  if (file.size === 0)
    return fail("bad_request", "That file is empty. Choose your resume and try again.", 400);
  if (file.size > UPLOAD_LIMITS.maxBytes) return fail("too_large", TOO_LARGE, 413);
  return file;
}
