// What ./build.ts writes (git-ignored).
declare module "@generated/light/server.js" {
  import type { Printing } from "@/lean/app/context";
  export const plainPages: Readonly<Record<string, string>>;
  export const print: (name: string, request: Printing) => Promise<string | null>;
}
