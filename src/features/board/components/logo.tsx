"use client";

import { useState } from "react";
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
          "grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-white shadow-line in-[.b-hire-row]:row-[1/3] in-[.b-hire-row]:size-7 in-[.b-hire-row]:rounded-lg in-[.b-top-row]:size-7 in-[.b-top-row]:rounded-lg max-sm:in-[.b-job-sheet_.b-p-head]:hidden [.b-co-all.b-co-all_&]:size-7 [.b-co-all.b-co-all_&]:rounded-lg [.b-co-all.b-co-all_&]:text-[13px] [.b-co-pick_&]:size-6.5 [.b-co-pick_&]:flex-none [.b-co-pick_&]:rounded-[7px] [.b-hire-list.b-hire-list_&]:row-[auto] [.b-hire-list.b-hire-list_&]:size-9 [.b-hire-list.b-hire-list_&]:rounded-[10px] [.b-row.b-row_&]:mt-px [.b-row.b-row_&]:size-10 [.b-row.b-row_&]:rounded-[10px] max-sm:[.b-row.b-row_&]:size-9",
          picture === src && "[&_img]:size-full [&_img]:object-cover",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="size-9 object-contain in-[.b-hire-row]:size-5.25 in-[.b-top-row]:size-5.25 [.b-co-pick_&]:size-4.75 [.b-hire-list.b-hire-list_&]:size-6.5 [.b-row.b-row_&]:size-7"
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
    <span
      aria-hidden
      className={cn(
        "grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-[#f3f4f8] text-[17px] font-medium text-[#565b6b] shadow-none in-[.b-hire-row]:row-[1/3] in-[.b-hire-row]:size-7 in-[.b-hire-row]:rounded-lg in-[.b-row.b-sel]:bg-white in-[.b-top-row]:size-7 in-[.b-top-row]:rounded-lg in-[.b-top-row]:text-[13px] max-sm:in-[.b-job-sheet_.b-p-head]:hidden [&_img]:size-9 [&_img]:object-contain in-[.b-hire-row]:[&_img]:size-5.25 in-[.b-top-row]:[&_img]:size-5.25 [.b-co-all.b-co-all_&]:size-7 [.b-co-all.b-co-all_&]:rounded-lg [.b-co-all.b-co-all_&]:text-[13px] [.b-co-pick_&]:size-6.5 [.b-co-pick_&]:flex-none [.b-co-pick_&]:rounded-[7px] [.b-co-pick_&]:[&_img]:size-4.75 [.b-hire-list.b-hire-list_&]:row-[auto] [.b-hire-list.b-hire-list_&]:size-9 [.b-hire-list.b-hire-list_&]:rounded-[10px] [.b-hire-list.b-hire-list_&]:[&_img]:size-6.5 [.b-row.b-row_&]:mt-px [.b-row.b-row_&]:size-10 [.b-row.b-row_&]:rounded-[10px] [.b-row.b-row_&]:text-[15px] max-sm:[.b-row.b-row_&]:size-9 [.b-row.b-row_&]:[&_img]:size-7",
        className,
      )}
    >
      {logoLetter(company)}
    </span>
  );
}
