"use client";

import { useState } from "react";
import { LateImage } from "@/components/ui/late-image";
import { cn } from "@/lib/utils";
import { logoLetter } from "./logo-letter";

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

const FADE = "transition-opacity duration-150 ease-move";

export function Logo({
  company,
  src,
  className,
}: {
  company: string;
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
          "b-logo group grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-white text-[17px] font-medium text-[#565b6b] shadow-line",
          className,
        )}
      >
        {/* The letter is there at once; the picture fades in over it when it has arrived. */}
        <span
          aria-hidden
          className={cn(FADE, "col-start-1 row-start-1 group-has-[img[data-in]]:opacity-0")}
        >
          {logoLetter(company)}
        </span>
        <LateImage
          className={cn(
            FADE,
            "col-start-1 row-start-1 opacity-0 data-in:opacity-100",
            picture === src ? "size-full object-cover" : "size-3/4 object-contain",
          )}
          src={picture}
          alt=""
          width={34}
          height={34}
          onLoad={(event) => {
            event.currentTarget.dataset.in = "";
          }}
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
