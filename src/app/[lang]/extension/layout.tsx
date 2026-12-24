import type { ReactNode } from "react";
import { SiteFrame } from "@/components/site/site-frame";

// Renders the page's <main>: pages here must not add their own.
export default function ExtensionLayout({ children }: { children: ReactNode }) {
  return <SiteFrame>{children}</SiteFrame>;
}
