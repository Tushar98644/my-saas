import { DEFAULT_LOCALE, localeFromSegment, localeSegment } from "@/i18n/config";
import { keptRead, loadHiringReport } from "@/features/jobs/lib/companies/public-pages-load";
import { isoDay, reportCsv } from "@/content/hiring-report";

// Kept a day, like the page it sits under: a failed read throws, so Next keeps the last good file and reads again on the next visit.
export const dynamic = "force-static";
export const dynamicParams = false;
export const revalidate = 86400;
export const generateStaticParams = () => [{ lang: localeSegment(DEFAULT_LOCALE) }];

// The report's tables for spreadsheets; English only, like the page (src/proxy.ts serves it at /startup-hiring-report/data.csv).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  if (localeFromSegment((await params).lang) !== DEFAULT_LOCALE)
    return new Response("Not found", { status: 404 });
  const report = keptRead(await loadHiringReport());
  // Only during `next build` (keptRead). The build keeps a 404 like a page, until the daily run drops the jobs
  // cache; any other failed status, like the 503 this once sent, leaves the file uncached for the whole deploy,
  // so every visit would run a function. The report page in its empty state doesn't link this file.
  if (!report) return new Response("The report can't be read right now.", { status: 404 });
  return new Response(reportCsv(report), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="startup-hiring-report-${isoDay(report.builtAt)}.csv"`,
    },
  });
}
