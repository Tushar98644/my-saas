import "@/components/site-v2/site-v2.css";
import "@/components/dashboard/app-v3.css";
import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif, Newsreader } from "next/font/google";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { mePayload } from "@/app/api/me/payload";
import { AppShell } from "@/components/dashboard/app-shell";
import { ROUTES } from "@/components/site/routes";
import { SITE_V2_FONT_CLASSES, SiteV2Fonts } from "@/components/site-v2/fonts";
import { getMessages, MessagesFor } from "@/i18n/server";
import { getCurrentAccount } from "@/lib/auth/session";
import { log } from "@/lib/log";
import { REQUEST_PATH_HEADER, requestedPathWithin } from "@/lib/request-path";
import { cn } from "@/lib/utils";
import { DASHBOARD_NAMESPACES } from "./namespaces";
import { dashboardSeeds } from "./seeds";

// The board's faces: Geist for text, Newsreader for headings (components/dashboard/app-v3.css). Instrument Serif stays
// only while the letters are being chosen (board/letter-switch.tsx).
const boardSans = Geist({ subsets: ["latin"], display: "swap", variable: "--font-board-sans" });
const boardSerif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-board-serif",
});
const boardTitle = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-board-title",
});

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("dashboard");
  return {
    title: { template: meta.titleTemplate, default: meta.title },
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

// A dead cookie goes through /api/auth/expired, or src/proxy.ts would loop it back here.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const account = await getCurrentAccount();
  const request = await headers();
  const asked = request.get(REQUEST_PATH_HEADER);
  if (!account) {
    const next = requestedPathWithin(asked, ROUTES.dashboard);
    redirect(`/api/auth/expired?next=${encodeURIComponent(next)}`);
  }
  const { user } = account;
  // Full page loads only: a client navigation keeps the browser's own copies.
  const seeds =
    request.get("sec-fetch-dest") === "document" ? dashboardSeeds(user, asked) : undefined;
  // Spares the browser a GET /api/me before its first request; without it the browser asks itself.
  const me = await mePayload(user, account.billing).catch((error: unknown) => {
    log.warn("dashboard.me_failed", {}, error);
    return null;
  });
  // The public pages' frame class, so the app draws in the same tokens and faces.
  return (
    <MessagesFor namespaces={DASHBOARD_NAMESPACES}>
      <AppShell
        initialUser={user}
        initialMe={me}
        seeds={seeds}
        className={cn(
          SITE_V2_FONT_CLASSES,
          boardSans.variable,
          boardSerif.variable,
          boardTitle.variable,
          "site-v2",
          "app-v3",
        )}
      >
        <SiteV2Fonts />
        {children}
      </AppShell>
    </MessagesFor>
  );
}
