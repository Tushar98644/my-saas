import type { ReactNode } from "react";

// A page's title block in the board's one title style: the title, a line under it, actions at the end.
export function PageHeader({
  title,
  lead,
  before,
  actions,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  before?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-[18px] max-sm:first:-mt-1.5 lg:first:-mt-2.5">
      <div className="flex min-w-0 flex-[1_1_28rem] flex-col items-start">
        {before}
        <h1 className="text-[42px] leading-[1.1] text-(--ink) max-sm:text-[34px]">{title}</h1>
        {lead ? (
          <p className="mt-1.5 max-w-[66ch] text-[16px] leading-[1.55] text-(--ink-2) max-sm:text-[15.5px]">
            {lead}
          </p>
        ) : null}
        {children}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">{actions}</div>
      ) : null}
    </header>
  );
}
