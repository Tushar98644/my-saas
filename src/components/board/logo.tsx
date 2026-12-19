"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import s from "./board.module.css";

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

// The first letter of the name (skipping "The", digits and symbols), or a middle dot when it has no letter.
export function logoLetter(company: string): string {
  const words = company.match(/\p{L}+/gu) ?? [];
  const word = words.length > 1 && words[0]!.toLowerCase() === "the" ? words[1]! : words[0];
  return word ? Array.from(word)[0]!.toLocaleUpperCase() : "\u00b7";
}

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
      <span className={cn(s.logo, picture === src && s.logoFull, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={picture}
          alt=""
          width={34}
          height={34}
          loading="lazy"
          decoding="async"
          onError={() => setBroken(picture)}
        />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn(s.logo, s.mono, className)}>
      {logoLetter(company)}
    </span>
  );
}
