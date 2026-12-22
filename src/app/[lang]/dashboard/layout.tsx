import "@/components/site/site.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { ASK_START } from "@/features/dashboard/components/ask-start";
import { SITE_V2_FONT_CLASSES, SiteV2Fonts } from "@/components/site/fonts";
import { getMessages, MessagesFor } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { exampleLinks } from "./example-links";
import { DASHBOARD_NAMESPACES } from "./namespaces";
import { APP_PREFETCH_SCRIPT } from "@/lean/prefetch";

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("dashboard");
  return {
    title: { template: meta.titleTemplate, default: meta.title },
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

// The same file for everyone, kept by the CDN: it holds no account. The browser asks POST /api/start who is signed in.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <MessagesFor namespaces={DASHBOARD_NAMESPACES}>
      <script dangerouslySetInnerHTML={{ __html: ASK_START }} />
      <script dangerouslySetInnerHTML={{ __html: APP_PREFETCH_SCRIPT }} />
      <AppShell
        examples={await exampleLinks()}
        className={cn(SITE_V2_FONT_CLASSES, "site-v2", "app-v3")}
      >
        <SiteV2Fonts />
        {children}
      </AppShell>
    </MessagesFor>
  );
}
