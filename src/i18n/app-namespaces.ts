import type { Namespace } from "./messages";

export const APP_CHROME_NAMESPACES = [
  "app",
  "signIn",
  "otto",
  "upgrade",
  "ui",
] as const satisfies readonly Namespace[];
