"use client";

import { Minus, Plus } from "lucide-react";
import { useRef, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useFieldWords } from "./field-words";
import { Input, type InputProps } from "./input";
import { stepNumber } from "./step-number";

const STEP =
  "grid w-9 place-items-center rounded-[10px] text-ink transition-colors duration-150 hover:bg-surface-strong/70 disabled:text-ink/25 pointer-coarse:w-10";

function Step({ label, ...props }: { label: string } & ComponentProps<"button">) {
  // The arrow keys already do this in the box, so Tab goes past the two buttons.
  return <button type="button" tabIndex={-1} aria-label={label} className={STEP} {...props} />;
}

// A short count with its own minus and plus, in place of the browser's tiny arrows.
export function NumberInput({
  className,
  min,
  max,
  value,
  ...props
}: Omit<InputProps, "type" | "ref"> & { min: number; max: number; value: string }) {
  const words = useFieldWords();
  const box = useRef<HTMLInputElement>(null);
  const now = Number(value);
  return (
    <div className="relative">
      <Input
        {...props}
        ref={box}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        className={cn("pr-22 in-data-tool:pr-22 pointer-coarse:pr-24", className)}
      />
      <span className="absolute inset-y-1 right-1 flex">
        <Step
          label={words.less}
          disabled={value !== "" && now <= min}
          onClick={() => stepNumber(box.current, -1)}
        >
          <Minus className="size-4" aria-hidden />
        </Step>
        <Step
          label={words.more}
          disabled={value !== "" && now >= max}
          onClick={() => stepNumber(box.current, 1)}
        >
          <Plus className="size-4" aria-hidden />
        </Step>
      </span>
    </div>
  );
}
