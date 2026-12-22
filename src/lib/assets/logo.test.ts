import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { LOGO } from "./logo";

it("is the logo in public/brand", () => {
  const file = readFileSync("public/brand/otto-sensei-mark.svg", "utf8").trim();
  const packed = file
    .replace(/>\s+</g, "><")
    .replace(/\s+/g, " ")
    .replaceAll('"', "'")
    .replaceAll("#", "%23");
  expect(LOGO).toBe(`data:image/svg+xml,${packed}`);
});
