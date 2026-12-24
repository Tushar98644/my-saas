import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { OTTO_VIEWBOX } from "./palette";

export type OttoFrameProps = {
  size: number;
  className?: string;
  delay?: number;
  children: ReactNode;
};

export function OttoFrame({
  title,
  size,
  className,
  delay,
  children,
}: OttoFrameProps & { title: string }) {
  return (
    <svg
      viewBox={OTTO_VIEWBOX}
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={cn("shrink-0 overflow-visible", className)}
      style={delay === undefined ? undefined : ({ "--otto-delay": `${delay}s` } as CSSProperties)}
    >
      <title>{title}</title>
      {children}
    </svg>
  );
}
