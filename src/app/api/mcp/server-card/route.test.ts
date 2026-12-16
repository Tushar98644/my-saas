import { describe, expect, it } from "vitest";
import registry from "../../../../../docs/mcp/server.json";
import { OTTO_JOBS_PATH, OTTO_JOBS_SERVER } from "@/lib/mcp/server-info";
import { GET, OPTIONS } from "./route";

describe("/api/mcp/server-card", () => {
  it("serves the SEP-2127 card from the registry entry, kept by the CDN, readable from any origin", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/mcp-server-card+json");
    expect(res.headers.get("cache-control")).toContain("s-maxage=86400");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const card = await res.json();
    expect(card.$schema).toBe(
      "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    );
    expect(card.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(card).toMatchObject({
      name: registry.name,
      title: registry.title,
      description: registry.description,
      version: OTTO_JOBS_SERVER.version,
    });
    expect(card.description.length).toBeLessThanOrEqual(100);
    expect(card.remotes).toHaveLength(1);
    expect(card.remotes[0].type).toBe("streamable-http");
    expect(new URL(card.remotes[0].url).pathname).toBe(OTTO_JOBS_PATH);
    expect(card.remotes[0].supportedProtocolVersions).toContain("2025-06-18");
    // A card never lists tools (the extension leaves them to tools/list).
    expect(card).not.toHaveProperty("tools");
  });

  it("answers a preflight", () => {
    const res = OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-methods")).toContain("GET");
  });
});
