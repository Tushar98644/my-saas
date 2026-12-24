import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { CONTROL_HEIGHT, controlClasses } from "./input";

export type SelectProps = ComponentProps<"select"> & {
  invalid?: boolean;
};

export function Select({
  className,
  invalid,
  children,
  "aria-invalid": ariaInvalid,
  ...props
}: SelectProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <select
        {...props}
        aria-invalid={invalid || ariaInvalid || undefined}
        className={cn(controlClasses, CONTROL_HEIGHT, "field-select pr-10 in-data-tool:pr-10")}
      >
        {children}
      </select>
    </div>
  );
}
