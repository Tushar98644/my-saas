// Writes src/lib/mcp/tools-list.json, the tools/list answer the MCP route sends without loading the SDK.
// Run after changing a tool: bun scripts/checks/mcp-tools-list.ts (src/lib/mcp/static-replies.test.ts fails until then).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { sdkToolsList } from "../../src/lib/mcp/sdk-tools-list";

const file = join(import.meta.dirname, "../../src/lib/mcp/tools-list.json");
writeFileSync(file, `${JSON.stringify(await sdkToolsList(), null, 2)}\n`);
console.log(`Wrote ${file}`);
process.exit(0);
