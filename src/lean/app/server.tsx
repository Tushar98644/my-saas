/** @jsxImportSource @/lean */
// Prints a light page (docs/light-pages.md): its view inside its layouts, as Next.js would, but with none of Next.js
// or React in the browser. Bundled by ./build.ts into generated/light, which ./route.ts calls.
import type { Metadata, Viewport } from "next";
import { h, isValidElement, type VNode } from "preact";
import { renderToString } from "preact-render-to-string";
import { headTags, withRootMetadata } from "@/lean/head";
import type { LeanAssets } from "@/lean/assets";
import { inPagePath } from "@/lean/paths";
import { Fragment } from "@/lean/jsx-runtime";
import { DEFAULT_LOCALE, isEnabledLocale, localeFromSegment } from "@/i18n/config";
import { NEWEST_ANSWERS, READY_URL } from "@/features/board/lib/ready";
import { signedOutMe } from "@/features/account/lib/signed-out";
import { now, printing, type Printing } from "./context";
import { NotFound } from "./shims/next";
import { lift, pack, run, type NameOf } from "./tree";

type Params = Record<string, string>;
type Layout = (props: { children: unknown; params: Promise<Params> }) => unknown;
type View = {
  default: (props: { params: Promise<Params> }) => unknown;
  generateMetadata?: (props: { params: Promise<Params> }) => Promise<Metadata>;
  viewport?: Viewport;
};
// One page as ./build.ts wrote it down: its modules, outermost layout first, and its files' addresses.
export type LightPage = {
  view: View;
  layouts: { default: Layout }[];
  assets: Pick<LeanAssets, "js" | "font" | "title" | "sheet">;
  // Its sheet, printed in the page: a file of the site's own would be one more request. With the files on the CDN only
  // the fonts' rules are (assets.sheet has the rest): every read of a saved page costs its size (docs/light-pages.md).
  style: string;
  // The files with the letters English pages do without (./fonts.css).
  accents: readonly string[];
  // The chunks its script starts with, asked for beside it.
  chunks: readonly string[];
  // Whether it asks which answers are the newest as it opens.
  asks: boolean;
  // The "use client" modules its server components draw, by file.
  modules: Record<string, Record<string, unknown>>;
};

Object.assign(globalThis, {
  lightAddress: () => ({ path: now().path, params: now().params }),
});

const known = new WeakMap<LightPage, Map<unknown, string>>();
function namer(page: LightPage): NameOf {
  let names = known.get(page);
  if (!names) {
    names = new Map(
      Object.entries(page.modules).flatMap(([file, module]) =>
        Object.entries(module)
          .filter(([, value]) => typeof value === "function")
          .map(([name, value]) => [value, `${file}#${name}`] as const),
      ),
    );
    known.set(page, names);
  }
  return (type) => names.get(type) ?? null;
}

const HEAD_TAGS = new Set<unknown>(["link", "meta", "title"]);
const inHead = ({ type, props }: VNode<Record<string, unknown>>) =>
  HEAD_TAGS.has(type) ||
  (type === "style" && Boolean(props.href)) ||
  (type === "script" && props.type === "application/ld+json");

const json = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028|\u2029/g, " ");
const attributes = (props: Record<string, unknown>) =>
  renderToString(h("i", { ...props, children: undefined })).slice(2, -5);

// The page's HTML; null when there is no such page.
export async function printPage(page: LightPage, request: Printing): Promise<string | null> {
  return printing.run(request, async () => {
    const nameOf = namer(page);
    const params = Promise.resolve(request.params);
    const segment = localeFromSegment(request.params.lang ?? "");
    const locale = isEnabledLocale(segment) ? segment : DEFAULT_LOCALE;
    try {
      const [metadata, tree] = await Promise.all([
        page.view.generateMetadata?.({ params }) ?? {},
        run(
          page.layouts.reduceRight<unknown>(
            (children, layout) => h(layout.default as never, { children, params } as never),
            h(page.view.default as never, { params } as never),
          ),
          nameOf,
        ),
      ]);
      const html = tree as VNode<Record<string, unknown>>;
      const body = [html.props.children]
        .flat()
        .find((child) => isValidElement(child) && child.type === "body") as typeof html;
      const lifted: (typeof html)[] = [];
      const inside = lift(body.props.children, inHead, lifted);
      const head = headTags({
        meta: await withRootMetadata(locale, metadata),
        assets: page.assets as LeanAssets,
        style: page.style,
        viewport: page.view.viewport,
        inPlace: inPagePath(request.path, locale),
      });
      const chunks = page.chunks.map((src) => <link rel="modulepreload" href={src} />);
      const accents = (locale === DEFAULT_LOCALE ? [] : page.accents).map((href) => (
        <link rel="preload" href={href} as="font" crossorigin />
      ));
      const asked = page.asks ? (
        <link rel="preload" href={`${READY_URL}/${NEWEST_ANSWERS}`} as="fetch" crossorigin />
      ) : null;
      const extra = lifted.map((vnode) => renderToString(vnode)).join("");
      const inner = renderToString(h("div", null, inside as never)).slice(5, -6);
      const data = json({ params: request.params, me: signedOutMe(), tree: pack(inside, nameOf) });
      return [
        `<!DOCTYPE html><html${attributes({ ...html.props })}><head>`,
        String(
          <Fragment>
            {head}
            {accents}
            {chunks}
            {asked}
          </Fragment>,
        ),
        extra,
        `</head><body${attributes({ ...body.props })}>${inner}`,
        `<script type="application/json" id="page-data">${data}</script></body></html>`,
      ].join("");
    } catch (error) {
      if (error instanceof NotFound) return null;
      throw error;
    }
  });
}
