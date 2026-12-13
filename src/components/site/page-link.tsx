import Link from "next/link";
import type { ComponentProps } from "react";
import { isLeanPath } from "@/lean/paths";

export type PageLinkProps = ComponentProps<typeof Link>;

// next/link's own props, which a plain <a> must not get.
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

// The props for a plain <a> to a lean page (src/lean/paths.ts), or null for any other address.
export function leanAnchorProps(props: PageLinkProps): ComponentProps<"a"> | null {
  if (typeof props.href !== "string" || !isLeanPath(props.href)) return null;
  return Object.fromEntries(
    Object.entries(props).filter(([name]) => !LINK_ONLY.has(name)),
  ) as ComponentProps<"a">;
}

// next/link, except to a lean page: that is a plain <a>, a normal page load with no RSC request for a static file.
export function PageLink(props: PageLinkProps) {
  const anchor = leanAnchorProps(props);
  return anchor ? <a {...anchor} /> : <Link {...props} />;
}
