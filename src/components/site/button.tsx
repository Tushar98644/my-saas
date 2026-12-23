import type { ComponentProps } from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

// primary: the brand key; ghost: the white key with a ring (the home page's second button); quiet: no fill until hovered; max: the Max plan's dark green; danger: the brand key in red.
export type SiteButtonVariant = "primary" | "ghost" | "quiet" | "max" | "danger";
export type SiteButtonSize = "sm" | "md" | "lg";

// On the public pages every button is as tall as a thumb on phones.
const BASE =
  "relative inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 font-sans text-[14px]/none font-medium tracking-[-0.006em] whitespace-nowrap transition duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 max-sm:[.site-v2:not(.app-v3)_&]:min-h-11 [&_svg]:flex-none [&_svg:not([class*='size-'])]:size-4";

const VARIANTS: Record<SiteButtonVariant, string> = {
  primary: "bg-(--brand) text-white hover:bg-(--brand-2)",
  ghost: "bg-surface text-ink shadow-[0_0_0_1px_var(--line-2)] hover:shadow-[0_0_0_1px_var(--ink)]",
  quiet: "text-ink hover:bg-(--surface-3)",
  max: "bg-(--brand) text-white hover:bg-(--brand-2)",
  danger: "bg-fail text-white hover:bg-[#a8341f]",
};

const SIZES: Record<SiteButtonSize, string | undefined> = {
  sm: "h-[38px] px-[18px] pointer-coarse:h-10",
  md: undefined,
  lg: "h-12 px-6 text-[16px]/none",
};

// For links and buttons alike; Tailwind classes passed in className win over the kit's.
export function siteButton({
  variant = "primary",
  size = "md",
  className,
}: { variant?: SiteButtonVariant; size?: SiteButtonSize; className?: string } = {}): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export type SiteButtonProps = ComponentProps<"button"> & {
  variant?: SiteButtonVariant;
  size?: SiteButtonSize;
  loading?: boolean;
};

// Defaults to type="button" so a button inside a form never submits it by accident.
export function SiteButton({
  variant,
  size,
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: SiteButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={siteButton({
        variant,
        size,
        className: cn(loading && "[&>svg:not(.animate-spin)]:hidden", className),
      })}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}
