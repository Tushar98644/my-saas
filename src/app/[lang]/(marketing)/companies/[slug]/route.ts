import { builtAssets } from "@/lean/assets";
import { companyPageFor } from "@/lean/pages/company";
import { companyPage } from "@/lib/job-feed/company-page-read";

// A company page as lean HTML (src/lean/pages/company.tsx): no React flight and no hydration, one ISR entry per
// address (no .rsc or segment files). Kept 3 days. The daily run rebuilds the rows on GitHub's runner but leaves
// this route alone: dropped daily, company pages made most of the site's cache writes (public-cache.ts), so a
// page shows new rows within 3 days. The first visit after that still gets the old page while the new one
// renders; a failed read throws, so Next keeps the last good page and reads again on the next visit. A company
// with no row yet is read through the jobs cache, which keeps it a day. An unknown company is a 404, kept as
// long. Route handlers get no layouts: companyPageFor checks the language and publishing itself.
export const dynamic = "force-static";
export const revalidate = 259200;

// None at build time: each address renders on its first visit (ISR), as the App Router page did.
export function generateStaticParams(): { lang: string; slug: string }[] {
  return [];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; slug: string }> },
): Promise<Response> {
  const { lang, slug } = await params;
  const page = await companyPageFor(lang, slug, companyPage, builtAssets());
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  // An empty company's page and a 404 stay out of search (the page says so in its head too).
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
