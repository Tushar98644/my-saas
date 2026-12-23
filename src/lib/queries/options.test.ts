import { afterEach, describe, expect, it } from "vitest";
import { noteExtension, savedPostsQuery } from "./options";

const staleTime = () => (savedPostsQuery("me").staleTime as () => number)();

describe("the saved posts", () => {
  afterEach(() => noteExtension(true));

  it("are asked for again soon only where Otto for Chrome may have saved one", () => {
    expect(staleTime()).toBe(30_000);
    noteExtension(false);
    expect(staleTime()).toBe(300_000);
    noteExtension(true);
    expect(staleTime()).toBe(30_000);
  });
});
