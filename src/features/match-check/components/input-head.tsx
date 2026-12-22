import type { ReactNode } from "react";
import { Tab, TabList } from "@/components/ui/tabs";

// A box's title and its two ways in, on one line; on a phone the ways in share the full width under the title.
export function InputHead({
  title,
  label,
  tabs,
}: {
  title: string;
  label: string;
  tabs: readonly { value: string; text: ReactNode; warm?: () => void }[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
      <h2 className="text-[16px]/6 font-semibold text-ink">{title}</h2>
      <TabList aria-label={label} className="max-sm:flex max-sm:w-full">
        {tabs.map(({ value, text, warm }) => (
          <Tab
            key={value}
            value={value}
            className="max-sm:flex-1"
            onFocus={warm}
            onPointerEnter={warm}
          >
            {text}
          </Tab>
        ))}
      </TabList>
    </div>
  );
}
