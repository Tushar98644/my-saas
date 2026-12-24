import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type EyebrowProps = ComponentProps<"p"> & {
  as?: "p" | "span" | "figcaption";
};

export function Eyebrow({ as: Tag = "p", className, ...props }: EyebrowProps) {
  return (
    <Tag
      {...props}
      className={cn(
        "text-xs/4 font-medium tracking-widest text-subtle uppercase v2:font-mono v2:text-[11px]/4 v2:tracking-[0.08em]",
        className,
      )}
    />
  );
}
