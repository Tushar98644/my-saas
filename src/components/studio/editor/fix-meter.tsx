import { countItems, lineState, type FixAllItem } from "./fix-all";
import s from "./fix.module.css";

// One mark per line, so the colours alone say how many are ready, waiting or need a fact.
export function FixMeter({ items, label }: { items: readonly FixAllItem[]; label: string }) {
  const { total, finished, running } = countItems(items);
  const marks = items.map((item) => <span key={item.bulletId} data-state={lineState(item)} />);
  if (running === 0)
    return (
      <div aria-hidden className={s.meter}>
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
      className={s.meter}
    >
      {marks}
    </div>
  );
}
