import Link from "next/link";
import type { ComponentProps } from "react";
import { isLeanPath } from "@/lean/paths";

export type PageLinkProps = ComponentProps<typeof Link>;

const LINK_ONLY = new Set([
  "prefetch",
  "replace",
  "scroll",
  "shallow",
  "locale",
  "passHref",
  "legacyBehavior",
  "onNavigate",
  "unstable_dynamicOnHover",
]);

export function leanAnchorProps(props: PageLinkProps): ComponentProps<"a"> | null {
  if (typeof props.href !== "string" || !isLeanPath(props.href)) return null;
  return Object.fromEntries(
    Object.entries(props).filter(([name]) => !LINK_ONLY.has(name)),
  ) as ComponentProps<"a">;
}

// A lean page is a static file: a plain <a>, so no RSC request is made for it.
export function PageLink(props: PageLinkProps) {
  const anchor = leanAnchorProps(props);
  return anchor ? <a {...anchor} /> : <Link {...props} />;
}
