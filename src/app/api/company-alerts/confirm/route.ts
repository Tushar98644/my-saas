import { getDb } from "@/db/client";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { ANONYMOUS_ID, captureServerEvent } from "@/lib/analytics/server";
import { alertPage, CONFIRM_PATH, pageWords } from "@/features/companies/lib/alerts/emails";
import { alertByToken, confirmAlert } from "@/features/companies/lib/alerts/records";
import { companyPage } from "@/features/jobs/lib/companies/company-page-read";
import { withApiLocale } from "@/lib/api/localize";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The confirmation email's link (double opt-in): GET asks, its button posts, and only the post turns the alert on.

const tokenOf = (req: Request) => new URL(req.url).searchParams.get("t") ?? "";

// The company's name as its page shows it; the slug when the page is gone.
async function nameOf(slug: string): Promise<string> {
  try {
    return (await companyPage(slug))?.name ?? slug;
  } catch {
    return slug;
  }
}

function invalid(): Response {
  const t = pageWords(DEFAULT_LOCALE);
  return alertPage(400, DEFAULT_LOCALE, { title: t.confirmTitle, message: t.invalid });
}

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const token = tokenOf(req);
  try {
    const alert = await alertByToken(await getDb(), token);
    if (!alert) return invalid();
    const t = pageWords(alert.locale);
    const company = await nameOf(alert.company);
    if (alert.confirmed) {
      return alertPage(200, alert.locale, {
        title: t.confirmTitle,
        message: fmt(t.confirmDone, { company }),
      });
    }
    return alertPage(200, alert.locale, {
      title: t.confirmTitle,
      message: fmt(t.confirmAsk, { company }),
      action: `${CONFIRM_PATH}?${new URLSearchParams({ t: token })}`,
      press: t.confirmPress,
    });
  } catch (error) {
    log.error("company_alerts.confirm_page_failed", error);
    const t = pageWords(DEFAULT_LOCALE);
    return alertPage(500, DEFAULT_LOCALE, { title: t.confirmTitle, message: t.failed });
  }
});

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  try {
    const alert = await confirmAlert(await getDb(), tokenOf(req), Date.now());
    if (!alert) return invalid();
    captureServerEvent(ANONYMOUS_ID, "company_alert_confirmed", {
      company: alert.company.slice(0, 40),
    });
    log.info("company_alerts.confirmed");
    const t = pageWords(alert.locale);
    return alertPage(200, alert.locale, {
      title: t.confirmTitle,
      message: fmt(t.confirmDone, { company: await nameOf(alert.company) }),
    });
  } catch (error) {
    log.error("company_alerts.confirm_failed", error);
    const t = pageWords(DEFAULT_LOCALE);
    return alertPage(500, DEFAULT_LOCALE, { title: t.confirmTitle, message: t.failed });
  }
});
