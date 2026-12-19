import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import s from "./page-header.module.css";

// A page's title block in the board's one title style: the title, a line under it, actions at the end.
export function PageHeader({
  title,
  phrase,
  lead,
  eyebrow,
  before,
  actions,
  titleClassName,
  className,
  children,
}: {
  title: ReactNode;
  phrase?: ReactNode;
  lead?: ReactNode;
  eyebrow?: ReactNode;
  before?: ReactNode;
  actions?: ReactNode;
  titleClassName?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={cn(s.header, className)}>
      <div className={s.words}>
        {before}
        {eyebrow ? <div className={s.eyebrow}>{eyebrow}</div> : null}
        <h1 className={cn(s.title, titleClassName)}>{title}</h1>
        {phrase ? <p className={s.lead}>{phrase}</p> : null}
        {typeof lead === "string" ? (
          <p className={s.lead}>{lead}</p>
        ) : lead ? (
          <div className={s.lead}>{lead}</div>
        ) : null}
        {children}
      </div>
      {actions ? <div className={s.actions}>{actions}</div> : null}
    </header>
  );
}
