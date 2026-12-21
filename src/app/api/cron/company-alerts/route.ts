import { runCompanyAlerts } from "@/features/companies/lib/alerts/run";
import { runCronRoute } from "@/lib/cron/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The daily digest of new jobs for "Email me new <company> jobs" (src/features/companies/lib/alerts/run.ts).
export function GET(req: Request): Promise<Response> {
  return runCronRoute(req, "company_alerts", (context) => runCompanyAlerts(context));
}

export const POST = GET;
