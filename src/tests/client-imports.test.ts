import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("..", import.meta.url));

// Imports kept at runtime: not `import type`, all-type braces or import().
const STATEMENT =
  /^(?:import|export)\s+(type\s+)?([^"';]*?)\s*from\s*["']([^"']+)["']|^import\s+["']([^"']+)["']/gm;

function onlyTypes(clause: string): boolean {
  const names = /^\{([^}]*)\}$/
    .exec(clause.trim())?.[1]
    ?.split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  return names !== undefined && names.length > 0 && names.every((name) => name.startsWith("type "));
}

function runtimeImports(source: string): string[] {
  const specs: string[] = [];
  for (const [, typeOnly, clause = "", from, sideEffect] of source.matchAll(STATEMENT)) {
    if (sideEffect) specs.push(sideEffect);
    else if (from && !typeOnly && !onlyTypes(clause)) specs.push(from);
  }
  return specs;
}

function resolve(spec: string, importer: string): string {
  if (!spec.startsWith("@/") && !spec.startsWith(".")) return spec;
  const base = spec.startsWith("@/")
    ? path.join(SRC, spec.slice(2))
    : path.resolve(path.dirname(importer), spec);
  const tries = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`];
  const found = tries.find((file) => existsSync(file) && statSync(file).isFile());
  if (!found) throw new Error(`Can't resolve ${spec} from ${importer}`);
  return path.relative(SRC, found);
}

// The import chain to every module the entry loads up front, packages included.
function chains(entry: string): Map<string, string[]> {
  const reached = new Map([[entry, [entry]]]);
  const queue = [entry];
  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    if (!/\.tsx?$/.test(file)) continue;
    const chain = reached.get(file) ?? [];
    for (const spec of runtimeImports(readFileSync(path.join(SRC, file), "utf8"))) {
      const target = resolve(spec, path.join(SRC, file));
      if (reached.has(target)) continue;
      reached.set(target, [...chain, target]);
      if (target.endsWith(".ts") || target.endsWith(".tsx")) queue.push(target);
    }
  }
  return reached;
}

function pathsTo(entry: string, wanted: (module: string) => boolean): string[] {
  return [...chains(entry)]
    .filter(([module]) => wanted(module))
    .map(([, chain]) => chain.join(" -> "));
}

const zod = (module: string) => module === "zod" || module.startsWith("zod/");

describe("code a page loads before anyone clicks", () => {
  it("follows real imports: the request schemas do load zod", () => {
    expect(pathsTo("lib/api/types.ts", zod)).toEqual(["lib/api/types.ts -> zod"]);
    expect(
      pathsTo("features/onboarding/lib/weak-line.ts", (module) =>
        module.startsWith("features/resume/lib/lint/"),
      ),
    ).not.toEqual([]);
  });

  it.each([
    "features/studio/components/studio-shell.tsx",
    "features/studio/components/steps/fix-step.tsx",
  ])("%s loads no zod", (entry) => {
    expect(pathsTo(entry, zod)).toEqual([]);
  });

  it("the root error page loads no copy table", () => {
    expect(
      pathsTo("app/global-error.tsx", (module) => module === "components/mascot/lines.ts"),
    ).toEqual([]);
    expect([...chains("components/mascot/error-lines.ts").keys()]).toEqual([
      "components/mascot/error-lines.ts",
    ]);
  });

  it("the setup predicates load no lint rules", () => {
    expect(
      pathsTo("features/onboarding/lib/checklist.ts", (module) =>
        module.startsWith("features/resume/lib/lint/"),
      ),
    ).toEqual([]);
  });

  it.each([
    [
      "features/applications/components/hub/application-hub.tsx",
      "features/letters/components/write-dialog.tsx",
    ],
    [
      "features/applications/components/hub/application-hub.tsx",
      "features/applications/components/application-dialog.tsx",
    ],
    [
      "features/applications/components/applications-page.tsx",
      "features/applications/components/application-dialog.tsx",
    ],
    [
      "features/applications/components/applications-page.tsx",
      "features/letters/components/letters-dialog.tsx",
    ],
    [
      "features/dashboard/components/dashboard-nav.tsx",
      "features/feedback/components/feedback-dialog.tsx",
    ],
    [
      "features/studio/components/account-menu.tsx",
      "features/feedback/components/feedback-dialog.tsx",
    ],
    [
      "features/account/components/page/account-view.tsx",
      "features/account/components/upgrade-dialog.tsx",
    ],
    [
      "features/eligibility/components/eligibility-card.tsx",
      "features/account/components/sign-in-dialog.tsx",
    ],
  ])("%s loads %s only when it opens", (entry, dialog) => {
    expect(pathsTo(entry, (module) => module === dialog)).toEqual([]);
  });
});
