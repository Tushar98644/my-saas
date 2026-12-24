import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { burstAllowed, resetBurstLimitsForTests } from "@/lib/limits/burst-limit";
import { publicJobId } from "@/features/jobs/lib/store/codes";
import { serveJobFiles } from "@/features/jobs/lib/match/job-files-testing";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import { saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { storedJobIds } from "@/features/jobs/lib/test-fixtures";
import { CEILINGS } from "@/lib/limits/ceiling";
import { log } from "@/lib/log";
import { HOUR_MS, MINUTE_MS } from "@/lib/time";
import { DELETE, GET, OPTIONS, POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/features/jobs/lib/companies/public-cache", async (original) => ({
  ...(await original<object>()),
  cachedForDay: (_name: string, load: unknown) => load,
}));

const NOW = Date.UTC(2026, 10, 21, 12, 30, 0);
const DAY = 24 * 60 * 60 * 1_000;
const LEGACY = "2025-11-25";
const MODERN = "2026-07-28";
const IP = "203.0.113.7";
const POST_TEXT = "Build services in Go and PostgreSQL.";
const MODERN_META = {
  "io.modelcontextprotocol/protocolVersion": MODERN,
  "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1" },
  "io.modelcontextprotocol/clientCapabilities": {},
};

type RpcReply = {
  id?: number | string | null;
  result?: Record<string, unknown> & {
    tools?: { name: string; title?: string; annotations?: Record<string, unknown> }[];
    structuredContent?: Record<string, unknown>;
    content?: { type: string; text: string }[];
    isError?: boolean;
  };
  error?: { code: number; message: string };
};

let nextId = 1;

function useUp(key: string, calls: number): void {
  for (let i = 0; i < calls; i++) burstAllowed(key, calls, MINUTE_MS);
}

function rpc(
  method: string,
  params: Record<string, unknown> | undefined,
  headers: Record<string, string> = {},
  ip = IP,
): Request {
  const notification = method.startsWith("notifications/");
  return new Request("http://localhost/api/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "x-forwarded-for": ip,
      ...headers,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      ...(notification ? {} : { id: nextId++ }),
      method,
      ...(params ? { params } : {}),
    }),
  });
}

async function reply(res: Response): Promise<RpcReply> {
  const text = await res.text();
  if (!(res.headers.get("content-type") ?? "").includes("text/event-stream"))
    return JSON.parse(text) as RpcReply;
  const data = text
    .split("\n")
    .filter((line) => line.startsWith("data: "))
    .map((line) => line.slice(6));
  return JSON.parse(data.at(-1)!) as RpcReply;
}

const legacy = (method: string, params?: Record<string, unknown>, ip = IP) =>
  POST(rpc(method, params, { "mcp-protocol-version": LEGACY }, ip));

async function legacyCall(name: string, args: Record<string, unknown>, ip = IP) {
  const res = await legacy("tools/call", { name, arguments: args }, ip);
  expect(res.status).toBe(200);
  return (await reply(res)).result!;
}

async function seedJobs(): Promise<string> {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "gitlab", company: "GitLab" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "gitlab" },
    [
      {
        externalId: "8638232002",
        company: "GitLab",
        title: "Senior Backend Engineer",
        location: "Remote, United States",
        remote: true,
        employmentType: "full_time",
        postedAt: NOW - DAY,
        validThrough: null,
        url: "https://job-boards.greenhouse.io/gitlab/jobs/8638232002",
        text: POST_TEXT,
      },
    ],
    NOW,
    { snapshot: true },
  );
  await rebuildMatchIndex(db, NOW);
  const [row] = await storedJobIds(db);
  return row!.id;
}

describe("/api/mcp", () => {
  let stopFiles: (() => Promise<void>) | null = null;
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    await resetDb();
    resetBurstLimitsForTests();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await stopFiles?.();
    stopFiles = null;
  });

  it("serves a 2025-era client: initialize, initialized, tools/list and both tools", async () => {
    const id = await seedJobs();
    const init = await POST(
      rpc("initialize", {
        protocolVersion: LEGACY,
        capabilities: {},
        clientInfo: { name: "vitest", version: "1" },
      }),
    );
    expect(init.status).toBe(200);
    expect(init.headers.get("access-control-allow-origin")).toBe("*");
    expect(init.headers.get("mcp-session-id")).toBeNull();
    const hello = (await reply(init)).result!;
    expect(hello).toMatchObject({
      protocolVersion: LEGACY,
      serverInfo: { name: "otto-jobs", title: "Otto Jobs" },
      capabilities: { tools: {} },
    });
    expect(hello.instructions).toMatch(/search.*fetch.*companies_hiring/s);

    expect((await legacy("notifications/initialized")).status).toBe(202);

    const listed = await reply(await legacy("tools/list"));
    const tools = listed.result!.tools!;
    expect(tools.map((tool) => tool.name)).toEqual(["search", "fetch", "companies_hiring"]);
    for (const tool of tools) {
      expect(tool.title).toBeTruthy();
      expect(tool.annotations).toMatchObject({
        title: tool.title,
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      });
    }

    const jobUrl = `http://localhost:3000/?job=${id}&utm_source=mcp&utm_medium=connector`;
    const found = await legacyCall("search", { query: "backend engineer jobs remote" });
    const results = [
      {
        id,
        title: "Senior Backend Engineer at GitLab (Remote, United States), via Greenhouse",
        url: jobUrl,
      },
    ];
    expect(found.isError).toBeFalsy();
    expect(found.structuredContent).toEqual({ results });
    expect(JSON.parse(found.content![0]!.text)).toEqual({ results });
    expect(found.content![1]!.text).toMatch(/1 of 1 matching open jobs/);

    const job = await legacyCall("fetch", { id });
    const details = job.structuredContent as { text: string; url: string; metadata: object };
    expect(details).toMatchObject({
      id,
      title: "Senior Backend Engineer at GitLab (Remote, United States), via Greenhouse",
      url: jobUrl,
      metadata: {
        company: "GitLab",
        remote: true,
        employmentType: "Full-time",
        source: "via Greenhouse",
      },
    });
    expect(details.text).toContain(`See the job: ${jobUrl} (via Greenhouse)`);
    expect(JSON.stringify([found, job])).not.toContain("greenhouse.io");
    expect(details.text).toMatch(
      /Tailor your resume to this job with Otto Sensei Pro: https?:\/\/\S+\/login\?next=%2Fdashboard%2Fjobs%3Ftailor%3D[\w-]+&utm_source=mcp&utm_medium=connector&utm_campaign=otto_jobs/,
    );
    expect(JSON.stringify(job)).not.toContain(POST_TEXT);
  });

  it("serves a 2026-07-28 client without a handshake", async () => {
    await seedJobs();
    const headers = { "mcp-protocol-version": MODERN, "mcp-method": "tools/list" };
    const res = await POST(rpc("tools/list", { _meta: MODERN_META }, headers));
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const tools = (await reply(res)).result!.tools!;
    expect(tools.map((tool) => tool.name)).toEqual(["search", "fetch", "companies_hiring"]);
    expect(tools[0]!.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: false });

    const call = await POST(
      rpc(
        "tools/call",
        { name: "search", arguments: { query: "gitlab" }, _meta: MODERN_META },
        { "mcp-protocol-version": MODERN, "mcp-method": "tools/call", "mcp-name": "search" },
      ),
    );
    expect(call.status).toBe(200);
    const results = (await reply(call)).result!.structuredContent!.results as { title: string }[];
    expect(results.map((result) => result.title)).toEqual([
      "Senior Backend Engineer at GitLab (Remote, United States), via Greenhouse",
    ]);
  });

  it("answers a client that puts its 2025 version on every message at the first try", async () => {
    const info = vi.spyOn(log, "info");
    const version = "2025-06-18";
    const _meta = { ...MODERN_META, "io.modelcontextprotocol/protocolVersion": version };
    const headers = { "mcp-protocol-version": version };
    const init = await POST(
      rpc("initialize", {
        protocolVersion: version,
        capabilities: {},
        clientInfo: { name: "vitest", version: "1" },
        _meta,
      }),
    );
    expect((await reply(init)).result).toMatchObject({ protocolVersion: version });
    expect((await POST(rpc("notifications/initialized", { _meta }, headers))).status).toBe(202);
    const listed = await POST(rpc("tools/list", { _meta }, headers));
    expect(listed.status).toBe(200);
    expect(listed.headers.get("access-control-allow-origin")).toBe("*");
    expect((await reply(listed)).result!.tools!.map((tool) => tool.name)).toEqual([
      "search",
      "fetch",
      "companies_hiring",
    ]);
    const logged = info.mock.calls.map(([event, fields]) => [event, fields?.fast]);
    info.mockRestore();
    expect(logged).toEqual([
      ["mcp.rpc", true],
      ["mcp.rpc", true],
      ["mcp.rpc", true],
    ]);
  });

  it("answers a bad or gone id and an empty search with what to do next", async () => {
    await seedJobs();
    const bad = await legacyCall("fetch", { id: "job-42" });
    expect(bad.isError).toBe(true);
    expect(bad.content![0]!.text).toMatch(/not an Otto job id.*search/);
    const gone = await legacyCall("fetch", { id: publicJobId(987_654) });
    expect(gone.isError).toBe(true);
    expect(gone.content![0]!.text).toMatch(/no longer open.*Run search again/);
    const none = await legacyCall("search", { query: "lighthouse keeper" });
    expect(none.structuredContent).toEqual({ results: [] });
    expect(none.content![1]!.text).toMatch(/^No open jobs matched those words\. Try fewer words/);
    const empty = await legacyCall("search", { query: "" });
    expect(empty.isError).toBe(true);
    expect(empty.content![0]!.text).toContain("Give at least one word");
    const long = await legacyCall("search", { query: "x".repeat(101) });
    expect(long.isError).toBe(true);
    expect(long.content![0]!.text).toContain("Use 100 characters or fewer");
    const noId = await legacyCall("fetch", { id: "" });
    expect(noId.content![0]!.text).toContain("Give a job id from the search tool's results");
  });

  it("limits tool calls per network, not the handshake", async () => {
    const ip = "203.0.113.9";
    useUp(`mcp:call:${ip}`, 60);
    expect((await legacy("tools/list", undefined, ip)).status).toBe(200);
    const limited = await legacy("tools/call", { name: "search", arguments: { query: "x" } }, ip);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    expect(limited.headers.get("access-control-allow-origin")).toBe("*");
    const body = (await limited.json()) as RpcReply;
    expect(body).toMatchObject({ jsonrpc: "2.0", error: { code: -32000 } });
    expect(typeof body.id).toBe("number");
    const hiring = await legacy(
      "tools/call",
      { name: "companies_hiring", arguments: { query: "x" } },
      ip,
    );
    expect(hiring.status).toBe(429);
    expect((await legacyCall("search", { query: "x" })).isError).toBeFalsy();
    const written = await (await getDb()).select().from(rateLimits);
    expect(written.filter(({ key }) => !key.startsWith("ceiling:mcp:"))).toEqual([]);
  });

  it("gives Claude's own addresses a higher limit and a door of their own, whatever the others claim to be", async () => {
    const call = { name: "search", arguments: { query: "x" } };
    const named = { "mcp-protocol-version": LEGACY, "user-agent": "Claude-User/1.0" };
    const from = async (ip: string) => (await POST(rpc("tools/call", call, named, ip))).status;
    for (const ip of ["160.79.104.10", "153.61.223.7", "203.0.113.10"])
      burstAllowed(`mcp:call:${ip}:hour`, 1, HOUR_MS, Date.now(), 60);
    expect(await from("160.79.104.10")).toBe(200);
    expect(await from("153.61.223.7")).toBe(200);
    expect(await from("203.0.113.10")).toBe(429);
    expect(CEILINGS.claude.hour).toBeGreaterThanOrEqual(300);
  });

  it("counts companies hiring for a role from company boards, with no job text", async () => {
    await seedJobs();
    const db = await getDb();
    await saveJobs(
      db,
      { source: "himalayas", board: "" },
      [
        {
          externalId: "https://himalayas.app/companies/beta/jobs/backend",
          company: "Beta",
          title: "Backend Engineer",
          location: "Remote",
          remote: true,
          employmentType: "full_time",
          postedAt: NOW - DAY,
          validThrough: null,
          url: "https://himalayas.app/companies/beta/jobs/backend",
          text: POST_TEXT,
        },
      ],
      NOW,
      { snapshot: false },
    );
    await rebuildMatchIndex(db, NOW);
    stopFiles = await serveJobFiles(db, NOW);
    const found = await legacyCall("companies_hiring", { query: "backend engineer", remote: true });
    const companies = [
      {
        company: "GitLab",
        openRoles: 1,
        exampleTitles: ["Senior Backend Engineer"],
        ottoUrl: "http://localhost:3000/company/gitlab?utm_source=mcp&utm_medium=connector",
        source: "via Greenhouse",
      },
    ];
    expect(found.isError).toBeFalsy();
    expect(found.structuredContent).toEqual({ companies });
    expect(JSON.parse(found.content![0]!.text)).toEqual({ companies });
    expect(found.content![1]!.text).toMatch(/^Showing 1 of 1 companies .* last 30 days/);
    expect(JSON.stringify(found)).not.toContain(POST_TEXT);
    const none = await legacyCall("companies_hiring", { query: "lighthouse keeper" });
    expect(none.structuredContent).toEqual({ companies: [] });
    expect(none.content![1]!.text).toMatch(/^No company posted a matching opening/);
    expect((await legacyCall("companies_hiring", { query: "" })).isError).toBe(true);
  });

  it("refuses batches and bodies it can't parse, so neither skips the tool-call limit", async () => {
    await seedJobs();
    const limitedIp = "203.0.113.11";
    useUp(`mcp:call:${limitedIp}`, 60);
    const call = (id: number) => ({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "search", arguments: { query: "engineer" } },
    });
    const send = (body: BodyInit, ip = limitedIp) =>
      POST(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
            "mcp-protocol-version": LEGACY,
            "x-forwarded-for": ip,
          },
          body,
        }),
      );
    const batch = await send(JSON.stringify(Array.from({ length: 70 }, (_, i) => call(i + 1))));
    expect(batch.status).toBe(400);
    expect(((await batch.json()) as RpcReply).error?.code).toBe(-32600);
    const broken = await send(JSON.stringify(call(1)).slice(0, -1));
    expect(broken.status).toBe(400);
    expect(((await broken.json()) as RpcReply).error?.code).toBe(-32700);
    // Runtimes strip a doubled BOM differently; either way the SDK runs only what the limiter saw.
    const bom = [0xef, 0xbb, 0xbf];
    const doubleBom = new Uint8Array([
      ...bom,
      ...bom,
      ...new TextEncoder().encode(JSON.stringify(call(1))),
    ]);
    expect([400, 429]).toContain((await send(doubleBom)).status);
    expect((await legacyCall("search", { query: "engineer" })).isError).toBeFalsy();
  });

  it("answers GET and DELETE with 405 and a preflight with CORS headers", async () => {
    for (const [method, handle] of [
      ["GET", GET],
      ["DELETE", DELETE],
    ] as const) {
      const res = handle();
      expect(res.status, method).toBe(405);
      expect(res.headers.get("allow")).toContain("POST");
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
    const preflight = OPTIONS();
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");
    expect(preflight.headers.get("access-control-allow-methods")).toContain("POST");
    for (const header of [
      "mcp-protocol-version",
      "mcp-session-id",
      "last-event-id",
      "authorization",
    ])
      expect(preflight.headers.get("access-control-allow-headers")!.toLowerCase()).toContain(
        header,
      );
    expect(preflight.headers.get("access-control-expose-headers")).toContain(
      "MCP-Protocol-Version",
    );
  });
});
