import localFont from "next/font/local";

// Geist, the pages' text face, cut to the weights the pages use (400 to 700): the same file the lean
// pages use, with the letters and signs English pages have, and every page waits for it (14 KB). The files are one family: a page
// fetches the others only for letters they hold.
export const geist = localFont({
  src: "../../lean/fonts/geist-latin.woff2",
  weight: "400 700",
  display: "swap",
  adjustFontFallback: "Arial",
  variable: "--font-site-sans",
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value:
        "U+0-A0,U+A3,U+A9,U+AB,U+B7,U+BB,U+D7,U+E7,U+E9-EA,U+F1,U+F7,U+2011,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+202F,U+20AC",
    },
  ],
});

// Nothing imports these by name: declaring them is what puts their @font-face rules in the page's CSS.
/** @public */
export const geistMore = localFont({
  src: "../../lean/fonts/geist-latin-more.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value: "U+C0-D6,U+D8-E6,U+E8,U+EB-F0,U+F2-F6,U+F8-FF,U+131,U+152-153",
    },
  ],
});

/** @public */
export const geistSigns = localFont({
  src: "../../lean/fonts/geist-signs.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value:
        "U+A1-A2,U+A4-A8,U+AA,U+AC-B6,U+B8-BA,U+BC-BF,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-2010,U+2012,U+2015-2017,U+201A-201B,U+201E-2021,U+2023-2025,U+2027-202E,U+2030-206F,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

/** @public */
export const geistMoney = localFont({
  src: "../../lean/fonts/geist-money.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value: "U+20A0-20AB,U+20AD-20C4",
    },
  ],
});

/** @public */
export const geistExtended = localFont({
  src: "./fonts/geist-latin-ext.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value: "U+100-17F,U+218-21B,U+1E9E",
    },
  ],
});

/** @public */
export const geistRare = localFont({
  src: "./fonts/geist-latin-rare.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value:
        "U+180-217,U+21C-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1D00-1DBF,U+1E00-1E9D,U+1E9F,U+1EF2-1EFF,U+2020,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});

/** @public */
export const geistVietnamese = localFont({
  src: "./fonts/geist-vietnamese.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value:
        "U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303-304,U+308-309,U+323,U+329,U+1EA0-1EF9,U+20AB",
    },
  ],
});

/** @public */
export const geistCyrillic = localFont({
  src: "./fonts/geist-cyrillic.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    { prop: "unicode-range", value: "U+301,U+400-45F,U+490-491,U+4B0-4B1,U+2116" },
  ],
});

/** @public */
export const geistCyrillicExtended = localFont({
  src: "./fonts/geist-cyrillic-ext.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "geist" },
    {
      prop: "unicode-range",
      value: "U+460-52F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F",
    },
  ],
});
