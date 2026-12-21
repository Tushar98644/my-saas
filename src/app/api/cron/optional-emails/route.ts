import { runOptionalEmails } from "@/lib/cron/optional-emails";
import { runCronRoute } from "@/lib/cron/run";
import { emailSender } from "@/features/notifications/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Daily from GitHub (daily.yml): every email is claimed before it's sent, so a repeated run sends nothing twice.
export function GET(req: Request): Promise<Response> {
  return runCronRoute(req, "optional_emails", (context) =>
    runOptionalEmails(context, { sender: emailSender() }),
  );
}

export const POST = GET;
