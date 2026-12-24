import { pageMessages } from "@/i18n/client";
import { isApiError } from "@/lib/api/client";

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

export type ErrorWords = { fallback: string; offline: string };

function pageWords(): ErrorWords | undefined {
  const page = pageMessages();
  return page && page.locale !== "en" ? page.messages.app?.errors : undefined;
}

export function errorMessage(error: unknown, given?: ErrorWords): string {
  const words = given ?? pageWords();
  if (words && isApiError(error, "network_error")) return words.offline;
  return isApiError(error) ? error.message : (words?.fallback ?? FALLBACK_MESSAGE);
}
