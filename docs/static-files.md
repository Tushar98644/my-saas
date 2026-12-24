# Scripts, styles, fonts and pictures from R2

Vercel counts every file a page loads. The app's own files (`.next/static`) were most of a page's requests, so
production can load them from the public R2 bucket's CDN (`data.ottosensei.com`), which counts none of them.

- **How:** `assetPrefix` in `next.config.ts` points at `STATIC_FILES_URL`. After `next build`,
  `scripts/site-build/static-files.ts` uploads three groups to the public bucket:
  - `.next/static` to `_next/static/`.
  - The search pages' files (`public/_l/a`) to `_next/lean/`. `servedAsset()` in `src/lean/served.ts` gives their
    address. The company, job list and visa sponsor pages are printed on GitHub: `filesOnCdn()` and `picturesOnCdn()` give theirs.
  - `public/board`, `/brand` and `/formats` to `_next/pictures/<version>/`. Always write a picture's address with
    `picture()` (`src/lib/assets/pictures.ts`). The version comes from what the pictures hold, so a changed one is a new address.
- **Few scripts:** `turbopackChunking` in `next.config.ts` joins a page's scripts into a few larger files, CDN or not.
- **Small drawings:** a page that lists many loads one picture of them all (`<ToolDrawing>`). After adding or redrawing
  one, run `node scripts/assets/drawings/tool-sets.mjs`.
- **Flags:** a browser draws an SVG symbol from no other site, so `flags.svg` is read from the CDN once and put into the page (`src/features/board/components/ui/flag.tsx`).
- **Stays on the site:** the home screen icon and the PDF fonts.
- **Pages kept in the browser:** with the CDN on, public pages may be shown again for 6 hours without a request (`src/lean/app/kept.ts`). After the first deploy with it, check one with `curl -I`: Vercel may answer with a header of its own.
- **Safe to deploy:** the upload runs before Vercel puts the deployment live. If a file can't be uploaded, or the CDN
  doesn't serve it the way a page needs, the build fails and the old deployment stays.
- **Checked:** the build also fails when a finished page still loads a file from the site itself (light-pages.md, "Limits").
- **Packed here, once:** scripts, styles and drawings go up Brotli'd at the tightest level, a tenth to a sixth smaller than Vercel's own packing.
- **Never overwritten:** names carry a hash of what they hold. Only new files are written, kept by browsers for a year.
- **Old tabs keep working:** files stay until no deploy of the last 60 days, nor any of the last 10, used them.
  Rolling back further than that needs a redeploy, not an instant rollback.
- **Source maps** never go to the bucket.
- **Off** without `STATIC_FILES_URL`, and always off for previews, `next dev` and tests.

## Turn it on (once)

1. Cloudflare, `ottosensei.com`, Rules, Transform Rules, **Modify Response Header**: when the hostname is
   `data.ottosensei.com` and the path starts with `/_next/`, **set static** `Access-Control-Allow-Origin` to `*`. Without
   it, a file a crawler asked for first is kept without that header, and browsers then refuse the scripts and fonts. The
   build checks this and fails, so a deployment never goes live without the rule. Don't delete it later.
2. Cloudflare, R2, Manage API tokens: a new token with _Object Read & Write_ on the bucket `otto-jobs` only.
3. Vercel, Settings, Environment Variables, **Production** only: `R2_STATIC_ACCESS_KEY_ID`,
   `R2_STATIC_SECRET_ACCESS_KEY`, and `STATIC_FILES_URL=https://data.ottosensei.com`. `R2_ACCOUNT_ID` is there already.
4. Redeploy. The build log says `[static-files] N files at https://data.ottosensei.com`.

To turn it off: delete `STATIC_FILES_URL` and redeploy.

These writes aren't in the month's count (`src/lib/r2/budget.ts`), whose key the build doesn't have: a few hundred the
first time, then only what changed. The count stops 200K short of the free plan, which leaves room for them.
