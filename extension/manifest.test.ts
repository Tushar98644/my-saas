import { describe, expect, it } from "vitest";
import { EDGE_DROPPED_KEYS, edgeManifest, JOB_MATCHES, manifest } from "./manifest";

describe("the extension's manifest", () => {
  it("asks for storage, activeTab and scripting, the job sites and Otto, and nothing broader", () => {
    const prod = manifest("prod", "1.2.3");
    expect(prod.permissions).toEqual(["storage", "activeTab", "scripting"]);
    expect(prod.host_permissions).toEqual([...JOB_MATCHES, "https://www.ottosensei.com/*"]);
    const { optional_host_permissions: optional, ...required } = prod;
    expect(JSON.stringify(required)).not.toMatch(/<all_urls>|\*:\/\/\*\/\*|https:\/\/\*\/\*/);
    expect(prod).not.toHaveProperty("key");
    expect(prod.version).toBe("1.2.3");
    expect(optional).toEqual(["https://*/*"]);
  });

  it("runs on LinkedIn's job pages only, and inside Greenhouse frames", () => {
    expect(JOB_MATCHES.filter((match) => match.includes("linkedin"))).toEqual([
      "https://www.linkedin.com/jobs/*",
    ]);
    const frames = manifest("prod", "1").content_scripts.find((script) => "all_frames" in script);
    expect(frames?.matches.every((match) => match.includes("greenhouse"))).toBe(true);
  });

  it("ships to Edge as the same store package, without Chrome-only keys", () => {
    const prod = manifest("prod", "1.2.3");
    expect(edgeManifest(prod)).toEqual(prod);
    const dev = edgeManifest({ ...manifest("dev", "1"), update_url: "https://example.com/u" });
    for (const name of EDGE_DROPPED_KEYS) expect(dev).not.toHaveProperty(name);
    expect(dev.permissions).toEqual(prod.permissions);
  });

  it("points the dev build at the local server with its pinned id", () => {
    const dev = manifest("dev", "1");
    expect(dev.host_permissions).toContain("http://localhost:3314/*");
    expect(dev).toHaveProperty("key");
  });
});
