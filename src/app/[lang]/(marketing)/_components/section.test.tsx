import { readFileSync } from "node:fs";
import path from "node:path";
import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Otto } from "@/components/mascot/otto";
import { OttoClient } from "@/components/mascot/otto-client";
import k from "@/components/site-v2/kit.module.css";
import { ClosingCta } from "./section";

// Every element in a tree, props included, without rendering any of them.
function types(node: ReactNode): unknown[] {
  if (Array.isArray(node)) return node.flatMap(types);
  if (!isValidElement<Record<string, ReactNode>>(node)) return [];
  return [node.type, ...Object.values(node.props).flatMap(types)];
}

describe("the closing call to action", () => {
  const props = {
    titleId: "end",
    title: "Ready when you are",
    pose: "read",
    art: "Otto reading",
    href: "/studio",
    action: "Check my resume",
  } as const;

  it("still draws Otto's whole SVG into the HTML", () => {
    const html = renderToStaticMarkup(<ClosingCta {...props} />);
    const otto = renderToStaticMarkup(
      <Otto pose="read" size={144} title="Otto reading" className={k.ctaOtto} />,
    );
    expect(otto).toMatch(/^<svg [^>]*aria-label="Otto reading"/);
    expect(html).toContain(otto);
  });

  it("draws him through a client part, so a page's payload carries his props, not his drawing", () => {
    const tree = ClosingCta(props);
    expect(types(tree)).toContain(OttoClient);
    expect(types(tree)).not.toContain(Otto);
    const source = readFileSync(
      path.join(process.cwd(), "src/components/mascot/otto-client.tsx"),
      "utf8",
    );
    expect(source.startsWith('"use client";')).toBe(true);
  });
});
