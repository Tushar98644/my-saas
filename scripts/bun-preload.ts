type Builder = {
  module?: (specifier: string, load: () => { exports: object; loader: "object" }) => void;
};
type BunRuntime = { plugin: (plugin: { name: string; setup: (build: Builder) => void }) => void };

// Next swaps "server-only" for an empty module on the server; plain bun scripts get the same, and a stand-in
// for next/root-params so modules that import src/i18n/server.tsx load (scripts/site-build/lean-build.ts).
try {
  (globalThis as { Bun?: BunRuntime }).Bun?.plugin({
    name: "server-only",
    setup(build) {
      build.module?.("server-only", () => ({ exports: {}, loader: "object" }));
      // Next's compiler writes next/root-params per app; a script has no request, so it reads no language.
      build.module?.("next/root-params", () => ({
        exports: { lang: async () => undefined },
        loader: "object",
      }));
    },
  });
} catch {
  // Every bun run loads this file, migrations included, so it must never stop one.
}

export {};
