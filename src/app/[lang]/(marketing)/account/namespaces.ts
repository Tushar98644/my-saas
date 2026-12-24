import { APP_CHROME_NAMESPACES } from "@/i18n/app-namespaces";
import type { Namespace } from "@/i18n/messages";

export const ACCOUNT_NAMESPACES = ["account"] as const satisfies readonly Namespace[];

export const ACCOUNT_PAGE_NAMESPACES = [
  ...ACCOUNT_NAMESPACES,
  ...APP_CHROME_NAMESPACES,
  "workProfile",
] as const satisfies readonly Namespace[];
