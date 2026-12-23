"use client";

import { useState } from "react";
import { LateImage } from "@/components/ui/late-image";
import { cn } from "@/lib/utils";
import { logoLetter } from "./logo-letter";

// Development only: a few real logos saved locally (public/_dev-logos, never committed) so the preview looks like
// the real board for companies the local sample has no logo of.
const DEV_LOGOS: Record<string, string> = {
  substack: "substack",
  "oak's lab": "oakslab",
  pennylane: "pennylane",
  "apollo graphql": "apollographql",
  "gecko robotics": "geckorobotics",
  stripe: "stripe",
  rho: "rho",
  "nightfall ai": "nightfall",
  elevenlabs: "elevenlabs",
  "trm labs": "trmlabs",
  notion: "notion",
  figma: "figma",
  linear: "linear",
  vercel: "vercel",
  shopify: "shopify",
  airbnb: "airbnb",
  spotify: "spotify",
  canva: "canva",
  grab: "grab",
  "mercado libre": "mercadolibre",
  revolut: "revolut",
  "sarvam ai": "sarvam",
};

// A list or a box of small ones sets their size once, on itself: [&_.b-logo]:size-7 (and [&_.b-logo_img]: for the picture).
export function Logo({
  company,
  src,
  className,
}: {
  company: string;
  // Its logo's address (BoardJob.logo); the first letter stands in without one, or when it doesn't load.
  src?: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const file = process.env.NODE_ENV !== "production" ? DEV_LOGOS[company.toLowerCase()] : undefined;
  const picture = src && src !== broken ? src : file ? `/_dev-logos/${file}.png` : null;
  if (picture) {
    return (
      <span
        className={cn(
          "b-logo grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-white shadow-line",
          className,
        )}
      >
        <LateImage
          className={picture === src ? "size-full object-cover" : "size-3/4 object-contain"}
          src={picture}
          alt=""
          width={34}
          height={34}
          onError={() => setBroken(picture)}
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "b-logo grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-[#f3f4f8] text-[17px] font-medium text-[#565b6b] shadow-none",
        className,
      )}
    >
      {logoLetter(company)}
    </span>
  );
}
