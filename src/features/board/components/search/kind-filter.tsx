"use client";

import { useState } from "react";
import { fmt } from "@/i18n/fmt";
import {
  GROUP_NAMES,
  type KindGroup,
  kindsIn,
  namesOfKinds,
  type WorkKind,
} from "@/features/board/lib/kinds";
import { useBoardWords } from "../ui/words";
import { Group, Option } from "./filters";

type Counts<K extends string> = Partial<Record<K, number>>;

// The kinds of work: a few groups first, and the arrow beside each opens the kinds inside.
export function KindFilter({
  title,
  on,
  counts,
  groups,
  onChange,
}: {
  title: string;
  on: readonly WorkKind[];
  counts: Counts<WorkKind>;
  // How many each group finds, where that isn't its kinds added up: a company hires for several.
  groups: Counts<KindGroup> | null;
  onChange: (role: WorkKind[]) => void;
}) {
  const words = useBoardWords();
  const [opened, setOpened] = useState<Partial<Record<KindGroup, boolean>>>({});
  const put = (kinds: readonly WorkKind[], add: boolean) => {
    const rest = on.filter((kind) => !kinds.includes(kind));
    onChange(add ? [...rest, ...kinds] : rest);
  };
  const kindRow = (kind: WorkKind, group?: KindGroup) => (
    <Option
      key={kind}
      className={group && "pl-8.5!"}
      on={on.includes(kind)}
      label={words.kind(kind)}
      count={counts[kind] ?? 0}
      onClick={() => {
        // Stays open when its last kind goes off again.
        if (group) setOpened({ ...opened, [group]: true });
        put([kind], !on.includes(kind));
      }}
    />
  );
  const rows = GROUP_NAMES.flatMap((group) => {
    const kinds = kindsIn(group).filter((kind) => (counts[kind] ?? 0) > 0 || on.includes(kind));
    if (kinds.length < 2) return kinds.map((kind) => kindRow(kind));
    const chosen = kinds.filter((kind) => on.includes(kind)).length;
    const whole = kindsIn(group).every((kind) => on.includes(kind));
    const open = opened[group] ?? (chosen > 0 && !whole);
    const label = words.kindOrGroup(group);
    const sum = kinds.reduce((n, kind) => n + (counts[kind] ?? 0), 0);
    return [
      <div key={group} className="relative">
        <Option
          className="pr-9! max-sm:pr-11!"
          on={whole || (chosen > 0 && "mixed")}
          label={label}
          count={groups ? groups[group] : sum}
          onClick={() => put(kindsIn(group), !whole)}
        />
        <button
          type="button"
          className="absolute inset-y-0 -right-2 grid w-8 cursor-pointer place-items-center rounded-lg text-soft hover:text-neutral-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pen-500 max-sm:w-11 [&_svg]:transition-[transform] [&_svg]:duration-150"
          aria-expanded={open}
          aria-label={fmt(words.t.filters.inGroup, { group: label })}
          onClick={() => setOpened({ ...opened, [group]: !open })}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path
              d="M3.5 5.25 7 8.75l3.5-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>,
      ...(open ? kinds.map((kind) => kindRow(kind, group)) : []),
    ];
  });
  return rows.length ? (
    <Group title={title} on={namesOfKinds(on).length}>
      {rows}
    </Group>
  ) : null;
}
