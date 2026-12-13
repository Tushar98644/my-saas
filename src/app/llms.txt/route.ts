import { appUrl } from "@/lib/env";
import { llmsTxt, translatedBlogs } from "@/lib/seo-pages/llms";

export const dynamic = "force-static";

export async function GET(): Promise<Response> {
  return new Response(llmsTxt(appUrl(), await translatedBlogs()), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
