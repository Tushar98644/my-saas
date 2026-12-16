"use client";

import Link from "next/link";
import type { ExtensionStatus as Status } from "@/components/extension/use-extension-connection";
import { buttonClasses } from "@/components/ui/button";
import { FolderCard } from "@/components/ui/folder-card";
import { LivePill } from "@/components/ui/live-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { useMessages } from "@/i18n/client";
import { CONNECT_PATH } from "@/lib/extension/links";
import { CHROME_STORE_URL } from "@/lib/extension/store";

// Connected says so; otherwise it's the install step, with the connect page for an extension already added.
export function ExtensionStatus({ status }: { status: Status }) {
  const { extension: t } = useMessages("dashboard");
  return (
    <FolderCard tab={t.tab} bodyClassName="flex flex-col gap-3" data-tour="dashboard-extension">
      {status === "loading" ? (
        <>
          <Skeleton className="h-6 w-2/3 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </>
      ) : status === "connected" ? (
        <>
          <LivePill announce={false}>{t.connected}</LivePill>
          <p className="text-sm/6 text-pretty text-muted">{t.connectedDetail}</p>
        </>
      ) : (
        <>
          <p className="text-lg/6 font-semibold tracking-[-0.02em] text-ink">{t.installTitle}</p>
          <p className="text-sm/6 text-pretty text-muted">
            {t.installDetail}
            {CHROME_STORE_URL ? null : ` ${t.soon}`}
          </p>
          {/* Beside Matches the card is taller than its text: the spare room goes above the button. */}
          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-2">
            {CHROME_STORE_URL ? (
              <a
                href={CHROME_STORE_URL}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses({ size: "sm" })}
              >
                {t.add}
              </a>
            ) : null}
            <span className="text-sm/5 text-muted">
              {t.added}{" "}
              <Link
                href={CONNECT_PATH}
                className="font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
              >
                {t.connect}
              </Link>
            </span>
          </div>
        </>
      )}
    </FolderCard>
  );
}
