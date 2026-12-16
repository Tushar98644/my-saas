import type { ComponentProps } from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import k from "./kit.module.css";

// primary: the brand key; ghost: the white key with a ring (the home page's second button); quiet: no fill until hovered; max: the Max plan's dark green; danger: the brand key in red.
export type SiteButtonVariant = "primary" | "ghost" | "quiet" | "max" | "danger";
export type SiteButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<SiteButtonVariant, string> = {
  primary: k.btnPri ?? "",
  ghost: k.btnGhost ?? "",
  quiet: k.btnQuiet ?? "",
  max: k.btnMax ?? "",
  danger: k.btnDanger ?? "",
};

const SIZES: Record<SiteButtonSize, string | undefined> = {
  sm: k.btnSm,
  md: undefined,
  lg: k.btnLg,
};

// For links and buttons alike; Tailwind classes passed in className win over the kit's.
export function siteButton({
  variant = "primary",
  size = "md",
  className,
}: { variant?: SiteButtonVariant; size?: SiteButtonSize; className?: string } = {}): string {
  return cn(k.btn, VARIANTS[variant], SIZES[size], className);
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
