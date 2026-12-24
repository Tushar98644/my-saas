"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export function Choices<T extends string>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
  className,
}: {
  legend: string;
  hideLegend?: boolean;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={hideLegend ? "sr-only" : "mb-2 text-[15px]/[1.35] font-medium text-ink"}>
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative inline-flex h-11 cursor-pointer items-center rounded-full border border-border-strong/45 bg-surface px-3.5 leading-tight font-medium text-ink transition-colors duration-150 hover:border-ink has-checked:border-(--paint) has-checked:bg-(--soft) has-checked:text-(--deep) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
