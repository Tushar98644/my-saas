import localFont from "next/font/local";

// Newsreader, the pages' title face, cut to one weight and one optical size (36, about a title's): the letters and
// signs English pages have, and every page waits for it (13 KB). The four files are one family: a page fetches the last three only for
// letters they hold, as in a company's or a city's name.
export const newsreader = localFont({
  src: "./fonts/newsreader-latin.woff2",
  weight: "400",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--font-board-title",
  declarations: [
    { prop: "font-family", value: "newsreader" },
    {
      prop: "unicode-range",
      value:
        "U+0-A0,U+A3,U+A9,U+AB,U+B7,U+BB,U+D7,U+E7,U+E9-EA,U+F1,U+F7,U+2011,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+202F,U+20AC",
    },
  ],
});

// Nothing imports these two by name: declaring them is what puts their @font-face rules in the page's CSS.
/** @public */
export const newsreaderMore = localFont({
  src: "./fonts/newsreader-latin-more.woff2",
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "newsreader" },
    {
      prop: "unicode-range",
      value:
        "U+A1-A2,U+A4-A8,U+AA,U+AC-B6,U+B8-BA,U+BC-D6,U+D8-E6,U+E8,U+EB-F0,U+F2-F6,U+F8-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-2010,U+2012,U+2015-2017,U+201A-201B,U+201E-2021,U+2023-2025,U+2027-202E,U+2030-206F,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

/** @public */
export const newsreaderExtended = localFont({
  src: "./fonts/newsreader-latin-ext.woff2",
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "newsreader" },
    {
      prop: "unicode-range",
      value:
        "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});

/** @public */
export const newsreaderVietnamese = localFont({
  src: "./fonts/newsreader-vietnamese.woff2",
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "newsreader" },
    {
      prop: "unicode-range",
      value:
        "U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303-304,U+308-309,U+323,U+329,U+1EA0-1EF9,U+20AB",
    },
  ],
});
