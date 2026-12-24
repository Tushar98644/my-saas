import { lightPage } from "@/lean/app/route";
import { refusePageFlood } from "@/lib/limits/flood";

// Kept by the CDN, not ISR: each made-up city name a bot tried was saved for good.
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
