import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MessagesProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { useBoardHref } from "./links";

function Links() {
  const linkTo = useBoardHref();
  return (
    <>
      <a href={linkTo("/", false)}>a</a>
      <a href={linkTo("/", false, { job: "x1" })}>b</a>
      <a href={linkTo("/map/berlin", true, { q: "data analyst" })}>c</a>
    </>
  );
}

const hrefs = (locale: Locale) =>
  [
    ...renderToStaticMarkup(
      <MessagesProvider locale={locale} messages={{}}>
        <Links />
      </MessagesProvider>,
    ).matchAll(/href="([^"]*)"/g),
  ].map((found) => found[1]!.replaceAll("&amp;", "&"));

describe("the board's links", () => {
  it("stay plain in English", () => {
    expect(hrefs("en")).toEqual(["/", "/?job=x1", "/map/berlin?q=data+analyst&fixture=1"]);
  });
  it("keep every other language's readers in their language", () => {
    expect(hrefs("pt-BR")).toEqual([
      "/pt-br",
      "/pt-br?job=x1",
      "/pt-br/map/berlin?q=data+analyst&fixture=1",
    ]);
  });
});
