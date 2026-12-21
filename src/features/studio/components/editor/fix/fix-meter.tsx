import { cn } from "@/lib/utils";
import { countItems, lineState, type FixAllItem, type LineState } from "./fix-all";

const COLOURS: Record<LineState, string> = {
  waiting: "bg-white",
  working: "bg-[color-mix(in_srgb,var(--paint-iris)_50%,#fff)]",
  ready: "bg-(--paint-iris)",
  asking: "bg-(--paint-coral)",
  failed: "bg-(--paint-coral)",
  accepted: "bg-(--paint-blue)",
  good: "bg-(--paint-blue)",
  kept: "bg-[#b5b7c6]",
};
const METER_CLASSES = "mt-3.5 ml-13.5 flex max-w-105 gap-1 max-sm:ml-0";

// One mark per line, so the colours alone say how many are ready, waiting or need a fact.
export function FixMeter({ items, label }: { items: readonly FixAllItem[]; label: string }) {
  const { total, finished, running } = countItems(items);
  const marks = items.map((item) => (
    <span
      key={item.bulletId}
      className={cn(
        "h-1.5 flex-1 rounded-full transition-colors duration-200 ease-[ease]",
        COLOURS[lineState(item)],
      )}
    />
  ));
  if (running === 0)
    return (
      <div aria-hidden className={METER_CLASSES}>
        {marks}
      </div>
    );
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={finished}
      className={METER_CLASSES}
    >
      {marks}
    </div>
  );
}
