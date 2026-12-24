import { createMcpHandler } from "@modelcontextprotocol/server";
import { log } from "@/lib/log";
import { createOttoJobsServer } from "./otto-jobs";

export const handler = createMcpHandler(createOttoJobsServer, {
  legacy: "stateless",
  // subscriptions/listen is refused at once: it would only hold a function open.
  maxSubscriptions: 0,
  onerror: (error) => log.info("mcp.rejected", { reason: error.message.slice(0, 200) }),
});
