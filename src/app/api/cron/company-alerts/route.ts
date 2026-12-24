import { runCompanyAlerts } from "@/features/companies/lib/alerts/run";
import { runCronRoute } from "@/lib/cron/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(req: Request): Promise<Response> {
  return runCronRoute(req, "company_alerts", (context) => runCompanyAlerts(context));
}

export const POST = GET;
