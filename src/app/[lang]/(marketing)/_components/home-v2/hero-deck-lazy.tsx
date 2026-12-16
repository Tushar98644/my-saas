"use client";

import dynamic from "next/dynamic";

// The deck loads after the page paints, so the hero's words come first; the box keeps its height meanwhile.
export const HeroDeckLazy = dynamic(() => import("./hero-deck").then((module) => module.HeroDeck), {
  ssr: false,
  loading: () => <div className="h-[34rem]" />,
});
