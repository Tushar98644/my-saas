import { DEFAULT_LOCALE, localeFromSegment, localeSegment } from "@/i18n/config";
import { keptRead, loadHiringReport } from "@/features/jobs/lib/companies/public-pages-load";
import { isoDay, reportCsv } from "@/content/hiring-report";

// A failed read throws, so Next keeps the last good file and reads again on the next visit.
export const dynamic = "force-static";
export const dynamicParams = false;
export const revalidate = 86400;
export const generateStaticParams = () => [{ lang: localeSegment(DEFAULT_LOCALE) }];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  if (localeFromSegment((await params).lang) !== DEFAULT_LOCALE)
    return new Response("Not found", { status: 404 });
  const report = keptRead(await loadHiringReport());
  // A 404 is kept like a page; a 503 is not, so every visit would run a function.
  if (!report) return new Response("The report can't be read right now.", { status: 404 });
  return new Response(reportCsv(report), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="startup-hiring-report-${isoDay(report.builtAt)}.csv"`,
    },
  });
}
