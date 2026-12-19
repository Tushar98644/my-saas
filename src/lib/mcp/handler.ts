import { createMcpHandler } from "@modelcontextprotocol/server";
import { log } from "@/lib/log";
import { createOttoJobsServer } from "./otto-jobs";

// The SDK, the tool schemas and the job search load only when the route imports this, for a request that needs them.
export const handler = createMcpHandler(createOttoJobsServer, {
  legacy: "stateless",
  // subscriptions/listen is refused at once: there is no news to send (OTTO_JOBS_CAPABILITIES), only a held function.
  maxSubscriptions: 0,
  onerror: (error) => log.info("mcp.rejected", { reason: error.message.slice(0, 200) }),
});
