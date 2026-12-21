import { appUrl } from "@/lib/env";
import { blogRss } from "@/content/blog/rss";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(blogRss(appUrl()), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
