import { llmsFullTxt } from "@/app/llms-full.txt/full-text";
import { billingOffer } from "@/features/billing/lib/intervals";
import { appUrl } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo/urls";
import { pageMarkdown } from "@/content/page-markdown";

export const dynamic = "force-static";
export const dynamicParams = false;

let cached: Map<string, string> | undefined;
function pages(): Map<string, string> {
  cached ??= pageMarkdown(llmsFullTxt(appUrl(), billingOffer()), appUrl());
  return cached;
}

const pathFrom = (parts: readonly string[]) =>
  parts.join("/") === "index" ? "/" : `/${parts.join("/")}`;

export function generateStaticParams(): { path: string[] }[] {
  return [...pages().keys()].map((path) => ({
    path: path === "/" ? ["index"] : path.slice(1).split("/"),
  }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = pathFrom((await params).path);
  const text = pages().get(path);
  if (text === undefined) return new Response("Not found", { status: 404 });
  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Search engines index the page itself, not this copy.
      Link: `<${absoluteUrl(path, appUrl())}>; rel="canonical"`,
    },
  });
}
