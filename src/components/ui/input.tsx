import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// 16px text on phones stops iOS from zooming in on focus.
export const controlClasses =
  "w-full min-w-0 rounded-[14px] border border-field-line bg-field text-base text-ink outline-hidden transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-subtle hover:border-field-line-hover read-only:cursor-default disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-strong/60 disabled:text-muted aria-invalid:border-fail aria-invalid:bg-fail-soft/50 keys:focus-visible:border-(--deep,var(--color-accent)) keys:focus-visible:ring-4 keys:focus-visible:ring-(--soft,var(--color-wash)) sm:text-sm app:field-ring in-data-tool:text-[16px] sm:in-data-tool:text-[16px]";
export const CONTROL_HEIGHT = "h-11 px-3.5 in-data-tool:h-12.5 in-data-tool:px-4";
const KIND: Partial<Record<string, string>> = { date: "field-date", number: "field-number" };

export type InputProps = ComponentProps<"input"> & {
  invalid?: boolean;
};

export function Input({
  className,
  invalid,
  type = "text",
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  return (
    <input
      {...props}
      type={type}
      aria-invalid={invalid || ariaInvalid || undefined}
      className={cn(controlClasses, CONTROL_HEIGHT, KIND[type], className)}
    />
  );
}
