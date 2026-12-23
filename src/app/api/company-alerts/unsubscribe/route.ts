import { getDb } from "@/db/client";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { alertPage, pageWords, UNSUBSCRIBE_PATH } from "@/features/companies/lib/alerts/emails";
import { alertByToken, stopAlerts } from "@/features/companies/lib/alerts/records";
import { withApiLocale } from "@/lib/api/localize";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Every company alert email's unsubscribe link and its List-Unsubscribe header. RFC 8058 one-click posts come from
// mail servers with no cookies: the link's token is the proof, and the post stops every company email to the
// address (its rows are deleted). GET only asks, since mail scanners open links.

const tokenOf = (req: Request) => new URL(req.url).searchParams.get("t") ?? "";

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const token = tokenOf(req);
  try {
    const alert = await alertByToken(await getDb(), token);
    if (!alert) {
      const t = pageWords(DEFAULT_LOCALE);
      return alertPage(200, DEFAULT_LOCALE, { title: t.stopTitle, message: t.stopDone });
    }
    const t = pageWords(alert.locale);
    return alertPage(200, alert.locale, {
      title: t.stopTitle,
      message: t.stopAsk,
      action: `${UNSUBSCRIBE_PATH}?${new URLSearchParams({ t: token, page: "1" })}`,
      press: t.stopPress,
    });
  } catch (error) {
    log.error("company_alerts.unsubscribe_page_failed", error);
    const t = pageWords(DEFAULT_LOCALE);
    return alertPage(500, DEFAULT_LOCALE, { title: t.stopTitle, message: t.failed });
  }
});

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const fromPage = new URL(req.url).searchParams.get("page") === "1";
  try {
    const stopped = await stopAlerts(await getDb(), tokenOf(req));
    log.info("company_alerts.unsubscribed", { found: Boolean(stopped), fromPage });
    if (!fromPage) return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    // A link already used (or never valid) still says done: the address gets nothing either way.
    const locale = stopped?.locale ?? DEFAULT_LOCALE;
    const t = pageWords(locale);
    return alertPage(200, locale, { title: t.stopTitle, message: t.stopDone });
  } catch (error) {
    log.error("company_alerts.unsubscribe_failed", error);
    const t = pageWords(DEFAULT_LOCALE);
    return fromPage
      ? alertPage(500, DEFAULT_LOCALE, { title: t.stopTitle, message: t.failed })
      : Response.json({ ok: false }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
});
