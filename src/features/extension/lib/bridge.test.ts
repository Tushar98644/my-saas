import { describe, expect, it } from "vitest";
import {
  EXTENSION_SOURCE,
  PAGE_SOURCE,
  readAllSitesMessage,
  readExtensionMessage,
  readPageMessage,
} from "./bridge";
import { savedPostBoardPath, savedPostFromHash } from "./links";

describe("the connect page's messages", () => {
  it("reads only well-formed messages from the right side", () => {
    expect(readPageMessage({ source: PAGE_SOURCE, type: "hello" })).toEqual({
      source: PAGE_SOURCE,
      type: "hello",
    });
    expect(
      readPageMessage({ source: PAGE_SOURCE, type: "token", token: "otto_ext_x", expiresAt: 5 }),
    ).toMatchObject({ token: "otto_ext_x" });
    expect(readPageMessage({ source: EXTENSION_SOURCE, type: "hello" })).toBeNull();
    expect(readPageMessage({ source: PAGE_SOURCE, type: "token", token: 5 })).toBeNull();
    expect(
      readPageMessage({ source: PAGE_SOURCE, type: "token", token: "x".repeat(200), expiresAt: 1 }),
    ).toBeNull();
    expect(readPageMessage("hello")).toBeNull();
    expect(
      readExtensionMessage({ source: EXTENSION_SOURCE, type: "ready", version: "0.1.0", email: 7 }),
    ).toEqual({
      source: EXTENSION_SOURCE,
      type: "ready",
      version: "0.1.0",
      email: null,
      allSites: null,
    });
    expect(
      readExtensionMessage({ source: PAGE_SOURCE, type: "connected", email: "a@b.c" }),
    ).toBeNull();
  });

  it("carries the every-site permission both ways", () => {
    expect(readPageMessage({ source: PAGE_SOURCE, type: "all-sites" })).toEqual({
      source: PAGE_SOURCE,
      type: "all-sites",
    });
    expect(
      readExtensionMessage({
        source: EXTENSION_SOURCE,
        type: "ready",
        version: "0.2.6",
        email: "a@b.c",
        allSites: false,
      }),
    ).toMatchObject({ allSites: false });
    const change = { source: EXTENSION_SOURCE, type: "all-sites", granted: true };
    expect(readAllSitesMessage(change)).toEqual(change);
    // Kept apart from the connect flow's own messages.
    expect(readExtensionMessage(change)).toBeNull();
    expect(readAllSitesMessage({ ...change, granted: "yes" })).toBeNull();
    expect(readAllSitesMessage({ ...change, source: PAGE_SOURCE })).toBeNull();
  });
});

describe("links from the extension", () => {
  it("open the saved post on the board", () => {
    expect(savedPostBoardPath("p1")).toBe("/dashboard/applications#saved-p1");
    expect(savedPostFromHash("#saved-p1")).toBe("p1");
    expect(savedPostFromHash("#application-p1")).toBeNull();
  });
});
