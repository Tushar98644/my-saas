import { userRoute } from "@/features/auth/lib/user-route";
import { limitReads } from "@/app/api/billing/read-limit";
import { BRAND } from "@/config/brand";
import { buildDataExport, zipStream } from "@/features/account/lib/data-export";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = userRoute<[Request]>(
  {
    signIn: "Sign in to download your data.",
    name: "account.export",
    failed: "Couldn't put your data together. Please try again.",
    download: true,
  },
  async (user) => {
    const limited = await limitReads("export", user.id);
    if (limited) return limited;
    const now = Date.now();
    const zip = await buildDataExport(user.id, now);
    const body = zipStream(zip, (end) => {
      if ("error" in end) log.error("account.export_stream_failed", end.error);
      else log.info("account.exported", { userId: user.id, bytes: end.bytes });
    });
    const name = `${BRAND.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-data-${new Date(now).toISOString().slice(0, 10)}.zip`;
    return new Response(body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
);
