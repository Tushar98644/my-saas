"use client";

import { use } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { formatFor, type Format } from "./intl";
import type { Messages, Namespace } from "./messages";
import { MessagesContext } from "./provider";

// The provider lives on its own so pages that only render it don't carry these hooks.
export { MessagesProvider, pageMessages } from "./provider";

export function useLocale(): Locale {
  return use(MessagesContext)?.locale ?? DEFAULT_LOCALE;
}

const missing = (namespace: Namespace) =>
  new Error(`"${namespace}" messages weren't passed here: add it to MessagesFor's namespaces.`);

export function useMessages<N extends Namespace>(namespace: N): Messages[N] {
  const messages = use(MessagesContext)?.messages[namespace];
  if (!messages) throw missing(namespace);
  return messages;
}

export function useWordsOr<N extends Namespace>(namespace: N) {
  const messages = use(MessagesContext)?.messages[namespace];
  return <T,>(given: T | undefined, pick: (messages: Messages[N]) => T): T => {
    if (given !== undefined) return given;
    if (!messages) throw missing(namespace);
    return pick(messages);
  };
}

export function useMessagesOr<N extends Namespace>(
  namespace: N,
  english: Messages[N],
): Messages[N] {
  return use(MessagesContext)?.messages[namespace] ?? english;
}

export function useProvidedMessages<N extends Namespace>(namespace: N): Messages[N] | undefined {
  return use(MessagesContext)?.messages[namespace];
}

export function useFormat(): Format {
  return formatFor(useLocale());
}
