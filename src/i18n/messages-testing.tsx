import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { MessagesProvider } from "./client";
import type { Locale } from "./config";
import type { Namespace } from "./messages";
import { MessagesFor, pickMessages } from "./server";

// For tests: a tree under the namespaces a page would send, in any locale (live or not).
export async function withMessages(
  locale: Locale,
  namespaces: readonly Namespace[],
  node: ReactNode,
): Promise<ReactNode> {
  return (
    <MessagesProvider locale={locale} messages={await pickMessages(locale, namespaces)}>
      {node}
    </MessagesProvider>
  );
}

// For tests: a job board page (src/app/[lang]/(site)) as HTML, inside the words its layout sends, in the language
// setRootLang() picked. Its parts are async, so it streams the way Next renders it.
export async function boardPageHtml(page: ReactNode | Promise<ReactNode>): Promise<string> {
  const stream = await renderToReadableStream(
    <MessagesFor namespaces={["boardFrame", "board"]}>{await page}</MessagesFor>,
  );
  await stream.allReady;
  return new Response(stream).text();
}
