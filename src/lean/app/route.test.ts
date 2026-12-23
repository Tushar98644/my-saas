import { expect, it, vi } from "vitest";
import { keptHeaders } from "./kept";

vi.mock("@generated/light/server.js", () => ({ print: vi.fn() }));

const CDN = { VERCEL_ENV: "production", STATIC_FILES_URL: "https://data.example.com" };

it("lets a browser keep a public page only while the CDN keeps the files it names", () => {
  expect(keptHeaders("(site)/companies", CDN)["Cache-Control"]).toContain("max-age=21600");
  expect(keptHeaders("(site)/companies", { VERCEL_ENV: "production" })).toEqual({});
  expect(keptHeaders("login", CDN)).toEqual({});
  expect(keptHeaders("(site)/account", CDN)).toEqual({});
});
