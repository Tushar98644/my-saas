import { limitNetworkThenDevice, type LimitScope } from "@/lib/api/limits";
import { fail } from "@/lib/api/respond";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText, type RateLimitResult } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";

// Each read fetches another site's page, so limits stop scripts using us as a crawler.
export const JOB_READ_LIMITS = { perDevicePerHour: 30, perIpPerHour: 120 } as const;

export async function limitJobReads(req: Request): Promise<Response | null> {
  const hit = await limitNetworkThenDevice(req, {
    key: "job",
    logAs: "job",
    ip: JOB_READ_LIMITS.perIpPerHour,
    device: JOB_READ_LIMITS.perDevicePerHour,
    windowMs: HOUR_MS,
  });
  return hit && tooMany(hit.scope, hit.result);
}

function tooMany(scope: LimitScope, result: RateLimitResult): Response {
  log.info("job.rate_limited", { scope });
  return fail(
    "rate_limited",
    `You've read a lot of job links this hour. Try again in ${waitText(result.retryAfterMs)}, or paste the job text instead.`,
    429,
    retryAfterHeader(result.retryAfterMs),
  );
}
