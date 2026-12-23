import type { PutMeta } from "@/features/jobs/lib/files/sink";
import { keepEmails } from "@/lean/served";
import { DAY_PAGES, type DayPage } from "./day-pages";

// Puts the day's pages into the public bucket (day-pages.ts): the build from the files next build left, and the site itself
// after each daily run, with the new jobs.

type Put = (key: string, bytes: Uint8Array, meta: PutMeta) => Promise<void>;

// Browsers keep a page six hours, as they do the light pages (kept.ts). The CDN asks for the new one after half an hour.
const PAGE = {
  type: "text/html; charset=utf-8",
  cache: "public, max-age=21600, s-maxage=1800, stale-while-revalidate=21600",
};

export async function putDayPage(
  put: Put,
  folder: string,
  { file, address }: Pick<DayPage, "file" | "address">,
  html: string,
): Promise<void> {
  // Half a page here would be the home page of everybody.
  if (!html.endsWith("</html>")) throw new Error(`${address} isn't a finished page.`);
  await put(folder + file, Buffer.from(keepEmails(html)), PAGE);
}

type Handler = (
  request: Request,
  context: { params: Promise<Record<string, string>> },
) => Promise<Response>;
const HANDLERS: Record<string, () => Promise<{ GET: Handler }>> = {
  "(site)": () => import("@/app/[lang]/(site)/route"),
  "(site)/companies": () => import("@/app/[lang]/(site)/companies/route"),
  "(site)/salaries": () => import("@/app/[lang]/(site)/salaries/route"),
  "(site)/map": () => import("@/app/[lang]/(site)/map/route"),
  "(site)/pricing": () => import("@/app/[lang]/(site)/pricing/route"),
};

// One after the other: they share four reads of the job files, and the server has little memory to spare. Returns the
// addresses that failed; each keeps the page it had.
export async function publishDayPages(
  put: Put,
  folder: string,
  deadline: number,
  report: (address: string, error: unknown) => void,
): Promise<string[]> {
  const failed: string[] = [];
  for (const page of DAY_PAGES) {
    try {
      if (Date.now() > deadline) throw new Error("No time left.");
      const { GET } = await HANDLERS[page.view]!();
      const reply = await GET(new Request(`https://day.invalid${page.address}`), {
        params: Promise.resolve({ lang: page.lang }),
      });
      if (!reply.ok) throw new Error(`${page.address}: ${reply.status}`);
      await putDayPage(put, folder, page, await reply.text());
    } catch (error) {
      report(page.address, error);
      failed.push(page.address);
    }
  }
  return failed;
}
