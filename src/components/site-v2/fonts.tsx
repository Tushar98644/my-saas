import { Geist, Geist_Mono, Newsreader } from "next/font/google";

// The job board's faces ((board)/board-preview/layout.tsx): Geist for text, Newsreader for titles.
const sans = Geist({ subsets: ["latin"], display: "swap", variable: "--font-site-sans" });
const title = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-site-title",
});

// Only code and figures in code are drawn in it, so no page waits for it.
const mono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-mono",
});

// The .site-v2 frame takes these: site-v2.css reads the variables.
export const SITE_V2_FONT_CLASSES = `${sans.variable} ${title.variable} ${mono.variable}`;

// Toasts, dialogs and the skip link render outside the frame, so :root gets the same faces while a public page is open.
export function SiteV2Fonts() {
  const faces = `--font-site-sans:${sans.style.fontFamily};--font-site-title:${title.style.fontFamily};--font-site-mono:${mono.style.fontFamily}`;
  return (
    <style href="site-v2-fonts" precedence="default">
      {`:root:has(.site-v2){--font-inter:${sans.style.fontFamily};${faces}}`}
    </style>
  );
}
