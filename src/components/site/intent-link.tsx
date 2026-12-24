"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { leanAnchorProps } from "./page-link";

export type IntentLinkProps = Omit<ComponentProps<typeof Link>, "prefetch"> & {
  held?: (href: string) => boolean;
};

// Prefetches on hover, touch or focus only: a link in view must not download the route for all.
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
