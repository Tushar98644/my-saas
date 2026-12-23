import { lightPage } from "@/lean/app/route";
import { refusePageFlood } from "@/lib/limits/flood";

// Printed on request and kept by the CDN, not saved as a page (ISR): each made-up city name a bot tried was saved for
// good. It holds only the city's name and photo, never its jobs, so a copy is right until the next deploy.
const PAGE_CACHE = "max-age=2592000";
const NOT_FOUND_CACHE = "max-age=86400";

const cityPage = lightPage("(site)/map/[city]");

export async function GET(
  request: Request,
  context: { params: Promise<{ lang: string; city: string }> },
): Promise<Response> {
  const flood = await refusePageFlood(request);
  if (flood) return flood;
  const page = await cityPage(request, context);
  page.headers.set("Vercel-CDN-Cache-Control", page.ok ? PAGE_CACHE : NOT_FOUND_CACHE);
  return page;
}
