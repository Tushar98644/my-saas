import { fail } from "@/lib/api/respond";
import type { AccountId, SignedIn } from "@/features/auth/lib/session";
import { resumeOf, resumePart } from "@/features/extension/lib/fill";
import { extensionPreflight, extensionRoute, fillRequired } from "@/features/extension/lib/route";
import { ResumeIdSchema } from "@/features/extension/lib/validation";
import { log } from "@/lib/log";
import { isPdfPageSize } from "@/features/resume/lib/pdf/page-size";
import { renderResumePdf } from "@/features/resume/lib/pdf/render";
import { templateOf } from "@/features/resume/lib/pdf/templates";
import { suggestedFileName } from "@/features/resume/lib/ops";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const LIMIT = { name: "resume_file", limit: 60, windowMs: HOUR_MS };

// The resume's PDF for a form's file field, drawn by the same renderer and template as a download from Otto.
export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const asked = ResumeIdSchema.safeParse(params.get("id"));
  const reads = (id: AccountId) => ({ resume: resumePart(id, asked.data) });
  type Asking = SignedIn<ReturnType<typeof reads>>;
  const draw = async ({ user, rows }: Asking, headers: Record<string, string>) => {
    const blocked = fillRequired(user, headers);
    if (blocked) return blocked;
    const size = params.get("size");
    const resume = resumeOf(rows.resume);
    if (!resume)
      return fail("not_found", "That resume isn't in your account any more.", 404, headers);
    const started = Date.now();
    const blob = await renderResumePdf(resume, {
      pageSize: isPdfPageSize(size) ? size : "LETTER",
      template: templateOf(resume),
    });
    log.info("extension.resume_file", { ms: Date.now() - started, bytes: blob.size });
    const name = suggestedFileName(resume);
    return new Response(blob, {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name.replace(/[^\w.-]+/g, "-")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      },
    });
  };
  return extensionRoute(req, LIMIT, draw, { reads });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
