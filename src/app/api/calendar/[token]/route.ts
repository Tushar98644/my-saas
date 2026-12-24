export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function gone(withBody: boolean): Response {
  return new Response(withBody ? "This calendar feed has been turned off.\n" : null, {
    status: 410,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export function GET(): Response {
  return gone(true);
}

export function HEAD(): Response {
  return gone(false);
}
