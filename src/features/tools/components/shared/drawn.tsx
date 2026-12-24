import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Ring({
  share,
  className,
  children,
}: {
  share: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid flex-none place-items-center *:[grid-area:1/1]", className)}>
      <svg className="size-full -rotate-90 fill-none stroke-9" viewBox="0 0 100 100" aria-hidden>
        <circle className="stroke-(--track,var(--soft))" cx="50" cy="50" r="45" />
        {share > 0 ? (
          <circle
            className="stroke-(--paint) [stroke-linecap:round]"
            cx="50"
            cy="50"
            r="45"
            pathLength={100}
            strokeDasharray={`${share} 100`}
          />
        ) : null}
      </svg>
      <div className="grid justify-items-center text-center">{children}</div>
    </div>
  );
}

export function Bars({ on, of, className }: { on: number; of: number; className?: string }) {
  if (of > 10) {
    return (
      <span
        aria-hidden
        className={cn("block h-1.75 rounded-full bg-(--track,var(--soft))", className)}
      >
        <span
          className="block h-full rounded-full bg-(--paint)"
          style={{ width: `${(on / of) * 100}%` }}
        />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn("flex gap-1.25", className)}>
      {Array.from({ length: of }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.75 max-w-8 flex-1 rounded-full",
            i < on ? "bg-(--paint)" : "bg-(--track,var(--soft))",
          )}
        />
      ))}
    </span>
  );
}

const MARKS = {
  good: "bg-(--deep) text-white",
  half: "bg-(--soft) text-(--deep)",
  bad: "bg-paint-coral-ink text-white",
  none: "shadow-[inset_0_0_0_1.5px_var(--color-paint-coral)]",
} as const;

const TICK = "M20 6 9 17l-5-5";
const WARNING =
  "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01";

export function Mark({ kind }: { kind: keyof typeof MARKS }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-5 flex-none place-items-center rounded-full", MARKS[kind])}
    >
      {kind === "none" ? null : (
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "size-3 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]",
            kind === "good" ? "stroke-[3.2]" : "stroke-[2.6]",
          )}
        >
          <path d={kind === "good" ? TICK : WARNING} />
        </svg>
      )}
    </span>
  );
}

export function Pill({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "flex-none rounded-full bg-(--soft) px-2.5 py-0.5 text-[14px]/5 font-semibold text-(--deep) tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  );
}

export const HIT =
  "rounded-md bg-(--soft) box-decoration-clone px-1.25 py-0.5 font-medium text-(--deep)";
