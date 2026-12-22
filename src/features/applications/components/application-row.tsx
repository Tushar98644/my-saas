"use client";

import { openView } from "@/features/dashboard/components/open-view";
import { Ellipsis, ExternalLink, PanelsTopLeft, PenLine, Trash2 } from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { Logo } from "@/features/board/components/ui/logo";
import { Button, buttonClasses } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/features/applications/lib/schema";
import { nextStep, type ApplicationStatus } from "@/features/applications/lib/status";
import { applicationHref } from "@/features/applications/lib/thread";
import { FollowUpChip } from "./follow-up-chip";
import { StatusMenu } from "./status-menu";
import { formatDay } from "@/features/dashboard/components/i18n";
import { applicationAnchor } from "./view";
import { useStatusMenuCopy } from "./use-status-copy";

export type ApplicationRowProps = {
  application: Application;
  logo: string | null;
  sent: string;
  now: number;
  onStatus: (application: Application, status: ApplicationStatus) => void;
  onEdit: (application: Application) => void;
  onDelete: (application: Application) => void;
};

export function ApplicationRow({
  application,
  logo,
  sent,
  now,
  onStatus,
  onEdit,
  onDelete,
}: ApplicationRowProps) {
  const t = useMessages("applications");
  const format = useFormat();
  const statusCopy = useStatusMenuCopy();
  const titleId = useId();
  const router = useRouter();
  const next = nextStep(application.status);
  const name = application.company;

  return (
    <li
      id={applicationAnchor(application.id)}
      className="grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 py-2.5 md:col-span-full md:grid-cols-subgrid md:items-center"
    >
      <Logo
        company={name}
        src={logo}
        className="size-9 self-start rounded-[9px] text-[14px] md:self-center [&_img]:size-6.75"
      />
      <div className="min-w-0 md:pr-3.5 md:pl-2.5">
        <div className="flex min-w-0 items-center gap-x-2.5 max-sm:flex-wrap">
          <h3
            id={titleId}
            className="max-w-full truncate text-base/6 font-semibold text-ink sm:shrink-0"
          >
            <ViewLink
              href={applicationHref(application.id)}
              className="underline-offset-4 hover:underline"
            >
              {name}
            </ViewLink>
          </h3>
          {application.role ? (
            <p className="min-w-0 truncate text-[15px]/6 text-ink max-sm:order-1 max-sm:w-full">
              {application.role}
            </p>
          ) : null}
          {application.jobUrl ? (
            <a
              href={application.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={fmt(t.row.jobPost, { name })}
              className={buttonClasses({
                variant: "ghost",
                size: "icon-sm",
                className: "-my-2 -ml-1.5 size-8 text-muted hover:text-ink",
              })}
            >
              <ExternalLink aria-hidden />
            </a>
          ) : null}
        </div>
        <div className="flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1 text-sm/5 text-muted">
          <p>
            {fmt(application.resumeId ? t.row.appliedSent : t.hub.applied, {
              day: formatDay(format, application.appliedAt, now),
              sent,
            })}
          </p>
          <FollowUpChip application={application} now={now} describedBy={titleId} />
        </div>
        {application.notes ? (
          <p className="mt-1.5 line-clamp-2 text-sm/6 whitespace-pre-line text-muted">
            {application.notes}
          </p>
        ) : null}
      </div>

      <div className="col-span-full flex flex-wrap items-center gap-2 md:col-[3/-1] md:grid md:grid-cols-subgrid md:*:justify-self-start">
        <StatusMenu
          application={application}
          onChange={(status) => onStatus(application, status)}
          copy={statusCopy}
        />
        {next ? (
          <Button
            variant="secondary"
            size="sm"
            aria-describedby={titleId}
            onClick={() => onStatus(application, next.status)}
          >
            {application.status === "applied" || application.status === "interview"
              ? t.next[application.status]
              : next.label}
          </Button>
        ) : null}
        <Menu
          label={fmt(t.row.actionsFor, { name })}
          align="end"
          triggerLabel={fmt(t.row.moreActionsFor, { name })}
          triggerClassName={buttonClasses({
            variant: "ghost",
            size: "icon-sm",
            className: "ml-auto text-muted hover:text-ink md:col-start-3 md:ml-0",
          })}
          trigger={<Ellipsis aria-hidden />}
          items={[
            {
              label: t.row.open,
              icon: PanelsTopLeft,
              onSelect: () => {
                const href = applicationHref(application.id);
                if (!openView(href)) router.push(href);
              },
            },
            { label: t.row.edit, icon: PenLine, onSelect: () => onEdit(application) },
            "separator",
            {
              label: t.row.delete,
              icon: Trash2,
              tone: "danger",
              onSelect: () => onDelete(application),
            },
          ]}
        />
      </div>
    </li>
  );
}
