// Where a picture in public/board, /brand or /formats is loaded from: the public bucket's CDN in production
// (next.config.ts writes the address in, docs/static-files.md), the site itself everywhere else. Its folder there is
// named after what all of them hold, so a changed picture is a new address and browsers keep each for a year.
export const picture = (path: `/${"board" | "brand" | "formats"}/${string}`): string =>
  `${process.env.PICTURES_URL ?? ""}${path}`;
