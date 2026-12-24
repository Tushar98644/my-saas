// Named after what the folder holds, so a changed picture is a new address: kept for a year.
export const picture = (path: `/${"board" | "brand" | "formats"}/${string}`): string =>
  `${process.env.PICTURES_URL ?? ""}${path}`;
