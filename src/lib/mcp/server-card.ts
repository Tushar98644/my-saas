import { SUPPORTED_PROTOCOL_VERSIONS } from "@modelcontextprotocol/server";
import registry from "../../../docs/mcp/server.json";

// The Otto Jobs Server Card (MCP SEP-2127, https://modelcontextprotocol.io/seps/2127-mcp-server-cards), served at
// /api/mcp/server-card, the place the extension reserves beside a streamable HTTP endpoint. Built from the registry
// entry (docs/mcp/server.json), so the two never disagree. A card names who the server is and how to connect, never
// its tools: the extension leaves those to tools/list on a live connection.
export const SERVER_CARD_SCHEMA =
  "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json";

export const SERVER_CARD_TYPE = "application/mcp-server-card+json";

export type ServerCard = {
  $schema: string;
  name: string;
  version: string;
  description: string;
  title: string;
  websiteUrl: string;
  icons: { src: string; mimeType: string }[];
  remotes: { type: "streamable-http"; url: string; supportedProtocolVersions: string[] }[];
};

export function serverCard(): ServerCard {
  return {
    $schema: SERVER_CARD_SCHEMA,
    name: registry.name,
    version: registry.version,
    description: registry.description,
    title: registry.title,
    websiteUrl: registry.websiteUrl,
    icons: [{ src: `${registry.websiteUrl}/icon.svg`, mimeType: "image/svg+xml" }],
    remotes: registry.remotes.map((remote) => ({
      type: "streamable-http" as const,
      url: remote.url,
      // What the SDK behind /api/mcp accepts.
      supportedProtocolVersions: [...SUPPORTED_PROTOCOL_VERSIONS],
    })),
  };
}
