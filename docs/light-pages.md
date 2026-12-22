# Light pages

Every public page a person can use (the job board, companies, map, salaries, pricing, sign-in, the tools, the legal pages, the account) is a **light page**: the same React components as the rest of the app, with no Next.js and no React in the browser. A first visit loads 105 to 200 KB, pictures and jobs included, instead of 330 to 590. The dashboard and the studio stay normal Next.js pages. Salary, blog and company pages are plain [lean pages](page-weight/architecture.md).

## How one works

| Step                                                                                                                                             | Where                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| A page is a `view.tsx` under `src/app/[lang]`, written like a `page.tsx`: server components, `generateMetadata`, the `layout.tsx` files above it | `src/app/[lang]/(site)`, `(marketing)`                            |
| The build finds the `"use client"` parts the page draws and bundles only those, with Preact in React's place                                     | `src/lean/app/graph.ts`, `build.ts`                               |
| It writes each page a style sheet with only the classes its own files name                                                                       | `src/lean/app/build.ts`                                           |
| A route handler prints the page and Next.js keeps the answer: for good, or a day for pages with jobs in them                                     | `src/app/[lang]/[page]/route.ts`, or a `route.ts` beside the view |
| In the browser the script reads the page's data (`#page-data`) and takes over the printed HTML                                                   | `src/lean/app/client.ts`                                          |

`bun run build` and `bun run dev` build them first (`scripts/site-build/lean-build.ts`) and print each page's size. After changing one while `next dev` runs, run `bun scripts/site-build/lean-build.ts --dev` again.

## Rules

- **Add one**: a folder with a `view.tsx`. One folder deep with no data, it is served already; add its address to `TOOL_PAGES` in `src/lean/paths.ts`. With data, or deeper, give it a `route.ts` like `(site)/salaries/route.ts`.
- **Data** comes from the `route.ts`: the printer has no database. Name the read in `src/lean/app/context.ts` and `shims/server.ts`.
- **Links** between pages are plain links (`isLeanPath`), so each click is a normal page load. Where there is a mouse, resting on a link for about 200 ms fetches its page ahead (`PREFETCH_RULES` in `src/lean/head.tsx`): plain pages only, never the app, sign-in, an API or an address with a query.
- `src/lean/app/shims` stands in for `react`, `react-dom` and `next/*`. A part of React 19 that Preact 10 lacks goes there.
- A value that differs between the server and the browser (the address, saved settings) goes through `useSyncExternalStore` with a server value, as in Next.js: the first draw must match the printed HTML.
- A value read from the browser while drawing (`?checkout=`, a saved setting) needs `<InBrowser>` (`components/site/in-browser.tsx`) around the part, or the first draw differs from the printed HTML.
- **Under 200 KB**: what only a click shows is a `lazyComponent`, whose code comes once the page is used (`components/ui/lazy.tsx`). A picture below the first screen is a `<LateImage>`. The page's own data holds what the first screen shows; the rest is asked for on use.
- **Weigh pages on the live site** too: it packs files less tightly than a test server may, and has the error reports and analytics a test build leaves out.
- Sentry (205 KB) is never loaded ahead: the first error brings it (`src/instrumentation-client.ts`).
- Tests and `next dev` need the `--dev` build: the other asks the live site's public files for jobs.
- Fonts: `src/lean/app/fonts.css` names the same files as `components/site/text-font.ts` and `title-font.ts`. Change both.
