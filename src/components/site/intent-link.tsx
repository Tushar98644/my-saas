"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { leanAnchorProps } from "./page-link";

export type IntentLinkProps = Omit<ComponentProps<typeof Link>, "prefetch"> & {
  // Says when the browser already has the page, so nothing is fetched ahead for it.
  held?: (href: string) => boolean;
};

// Prefetches on hover, touch or focus only: a link in view no longer downloads the route for everyone.
// A link to a lean page (src/lean/paths.ts) is a plain <a>: there is no route to prefetch.
export function IntentLink({
  onMouseEnter,
  onTouchStart,
  onFocus,
  held,
  ...props
}: IntentLinkProps) {
  const [intent, setIntent] = useState(false);
  const anchor = leanAnchorProps({ ...props, onMouseEnter, onTouchStart, onFocus });
  if (anchor) return <a {...anchor} />;
  return (
    <Link
      {...props}
      prefetch={intent && !(typeof props.href === "string" && held?.(props.href)) ? null : false}
      onMouseEnter={(event) => {
        setIntent(true);
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        setIntent(true);
        onTouchStart?.(event);
      }}
      onFocus={(event) => {
        setIntent(true);
        onFocus?.(event);
      }}
    />
  );
}
