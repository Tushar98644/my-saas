import "@/components/site/site.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE_V2_FONT_CLASSES, SiteV2Fonts } from "@/components/site/fonts";
import { signedOutMe } from "@/features/account/lib/signed-out";
import { askStartOr } from "@/features/dashboard/components/ask-start";
import { getMessages, MessagesFor } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { STUDIO_NAMESPACES } from "./namespaces";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages("studio");
  return { title: t.meta.title, robots: { index: false, follow: false } };
}

export const viewport: Viewport = { themeColor: "#f7f7fb" };

export default function StudioLayout({ children }: { children: ReactNode }) {
  // The signed-in app's frame, so the studio draws in the board's tokens and faces (app/globals.css).
  return (
    <div data-app-shell className={cn(SITE_V2_FONT_CLASSES, "site-v2", "app-v3", "app-studio")}>
      <script dangerouslySetInnerHTML={{ __html: askStartOr(signedOutMe()) }} />
      <SiteV2Fonts />
      <MessagesFor namespaces={STUDIO_NAMESPACES}>{children}</MessagesFor>
    </div>
  );
}
