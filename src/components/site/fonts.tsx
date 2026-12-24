import { Geist_Mono } from "next/font/google";
import { geist as sans } from "@/components/site/text-font";
import { newsreader as title } from "@/components/site/title-font";

const mono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-mono",
});

export const SITE_V2_FONT_CLASSES = `${sans.variable} ${title.variable} ${mono.variable}`;

// Toasts, dialogs and the skip link render outside the frame, so :root needs the same faces.
export function SiteV2Fonts() {
  const faces = `--font-site-sans:${sans.style.fontFamily};--font-site-title:${title.style.fontFamily};--font-site-mono:${mono.style.fontFamily}`;
  return (
    <style href="site-v2-fonts" precedence="default">
      {`:root:has(.site-v2){--font-inter:${sans.style.fontFamily};${faces}}`}
    </style>
  );
}
