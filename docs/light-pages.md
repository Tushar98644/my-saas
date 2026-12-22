# Light pages

Every public page a person can use (the job board, companies, map, salaries, pricing, sign-in, the tools, the legal pages, the account) is a **light page**: the same React components as the rest of the app, with no Next.js and no React in the browser. A first visit loads 105 to 200 KB, pictures and jobs included, instead of 330 to 590. The dashboard and the studio stay normal Next.js pages. Salary, blog and company pages are plain [lean pages](page-weight/architecture.md).

## How one works

| Step                                                                                                                                             | Where                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| A page is a `view.tsx` under `src/app/[lang]`, written like a `page.tsx`: server components, `generateMetadata`, the `layout.tsx` files above it | `src/app/[lang]/(site)`, `(marketing)`                            |
| The build finds the `"use client"` parts the page draws and bundles only those, with Preact in React's place                                     | `src/lean/app/graph.ts`, `build.ts`                               |
| It gives each page styles with only the classes its own files name, in its HTML                                                                  | `src/lean/app/build.ts`                                           |
| A route handler prints the page and Next.js keeps the answer: for good, or a day for pages with jobs in them                                     | `src/app/[lang]/[page]/route.ts`, or a `route.ts` beside the view |
| In the browser the script reads the page's data (`#page-data`) and takes over the printed HTML                                                   | `src/lean/app/client.ts`                                          |

`bun run build` and `bun run dev` build them first (`scripts/site-build/lean-build.ts`) and print each page's size. After changing one while `next dev` runs, run `bun scripts/site-build/lean-build.ts --dev` again.

## Switching

The home page, companies, salaries, the map, the tools list, pricing, `/company/<slug>` and `/map/<city>` show each other without a page load (`src/lean/app/switch.ts`; the list is `IN_PAGE_PATTERNS` in `src/lean/paths.ts`). A click takes the next page's HTML, the same file a page load would get, and puts its styles, body and script in place of this page's.

- **Requests:** a page costs one request the first time and none for the next 30 minutes (the last 12 pages stay in memory). It is asked for when a mouse rests on its link (65 ms in the top bar, 200 ms elsewhere), on the press for links in long lists, and 40 ms after a finger lands. Every company has the same page, so the second company costs no page at all.
- **Anything that fails is a normal page load:** no connection, a missing page or script, a page of another release. That last one is also asked for again past the browser's own store; when even the new one differs, this document is the old release, and every click is a normal load from then on. Sign-in, the account, another language and a promo link (`?code=`) are always one.
- **Back and Forward:** each step of the history has an id in its state, and the place it was left at is kept under that id in the tab's session storage (the last 50), so Back finds the row after a reload or a normal page load too. A `#` place on a page is a step of the same visit: going back from it only scrolls. Back while a page is on its way keeps this page.
- **History entries:** whatever writes the address keeps `window.history.state` (`setJobInAddress` in `features/board/components/search/address.ts`), or Back loses its place.
- **State that must be one for the document** belongs in a module every page loads, or on `globalThis` (`src/lib/queries/client.ts`): each page's script has its own copy of what only some pages share. A listener on `window` or `document` must go when its component does.
- **Add a page:** put its address in both patterns in `src/lean/paths.ts`, then time it and run `e2e/switching.spec.ts`.

## Rules

- **Add one**: a folder with a `view.tsx`. One folder deep with no data, it is served already; add its address to `TOOL_PAGES` in `src/lean/paths.ts`. With data, or deeper, give it a `route.ts` like `(site)/salaries/route.ts`.
- **Data** comes from the `route.ts`: the printer has no database. Name the read in `src/lean/app/context.ts` and `shims/server.ts`.
- **Links** between pages are plain links (`isLeanPath`). From one of the pages in `IN_PAGE_PATTERNS` to another, the click shows the page in the same document (Switching, below); every other click is a normal page load. Where there is a mouse, resting on a link for about 200 ms fetches its page ahead, and a link in a long list on the press alone (`src/lean/prefetch.ts`): plain pages only, never the app, sign-in, an API or an address with a query.
- `src/lean/app/shims` stands in for `react`, `react-dom` and `next/*`. A part of React 19 that Preact 10 lacks goes there.
- A value that differs between the server and the browser (the address, saved settings) goes through `useSyncExternalStore` with a server value, as in Next.js: the first draw must match the printed HTML.
- A value read from the browser while drawing (`?checkout=`, a saved setting) needs `<InBrowser>` (`components/site/in-browser.tsx`) around the part, or the first draw differs from the printed HTML.
- **Under 200 KB**: what only a click shows is a `lazyComponent`, whose code comes once the page is used (`components/ui/lazy.tsx`). A picture below the first screen is a `<LateImage>`. The page's own data holds what the first screen shows; the rest is asked for on use.
- **Weigh pages on the live site** too: it packs files less tightly than a test server may, and has the error reports and analytics a test build leaves out.
- **Two scripts a page**: the file every page shares and the page's own (`joined()` in `src/lean/app/build.ts`: Bun bundles, then Rolldown joins its up to 51 files). A page's own file holds its copy of what only some pages share, so moving to another page loads one new script. A part that comes later is a file of its own, made for that page.
- **No style sheet or logo file**: each page's styles and the logo are printed in its HTML, so nothing holds up the first paint.
- Sentry (205 KB) is never loaded ahead: the first error brings it (`src/instrumentation-client.ts`).
- Tests and `next dev` need the `--dev` build: the other asks the live site's public files for jobs.
- Fonts: `src/lean/app/fonts.css` names the same files as `components/site/text-font.ts` and `title-font.ts`. Change both.
