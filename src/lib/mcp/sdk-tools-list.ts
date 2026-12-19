import { createMcpHandler } from "@modelcontextprotocol/server";
import { createOttoJobsServer } from "./otto-jobs";

// The tools/list result exactly as the SDK builds it, for the generator script and the test that keeps the JSON true.
export async function sdkToolsList(): Promise<unknown> {
  const handler = createMcpHandler(createOttoJobsServer, { legacy: "stateless" });
  const body = { jsonrpc: "2.0", id: 1, method: "tools/list" };
  const res = await handler.fetch(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify(body),
    }),
    { parsedBody: body },
  );
  const data = (await res.text()).split("\n").find((line) => line.startsWith("data: "));
  if (res.status !== 200 || !data) throw new Error(`tools/list answered ${res.status}`);
  return (JSON.parse(data.slice(6)) as { result: unknown }).result;
}
