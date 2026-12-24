import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type MarkTone = "forest" | "green" | "sepia" | "amber" | "sky" | "mist";

const TONES: Record<MarkTone, string> = {
  forest: "bg-primary/8 text-primary",
  green: "bg-pass-soft text-pass-ink",
  sepia: "bg-otter-light text-otter",
  amber: "bg-warn-soft text-warn-ink",
  sky: "bg-(--sky) text-ink",
  mist: "bg-surface-muted text-ink",
};

export function CardMark({ icon: Icon, tone }: { icon: LucideIcon; tone: MarkTone }) {
  return (
    <span
      aria-hidden
      data-card-mark=""
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", TONES[tone])}
    >
      <Icon className="size-[1.125rem]" />
    </span>
  );
}
