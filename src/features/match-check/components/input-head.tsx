import type { ReactNode } from "react";
import { k } from "@/components/site/kit";
import { Tab, TabList, Tabs } from "@/components/ui/tabs";
import { BoxFrame } from "@/features/tools/components/shared/paste-box";
import { cn } from "@/lib/utils";

export function InputCard({
  title,
  label,
  tabs,
  invalid,
  value,
  onValueChange,
  onDragEnter,
  children,
}: {
  title: string;
  label: string;
  tabs: readonly { value: string; text: ReactNode; warm?: () => void }[];
  invalid: boolean;
  value: string;
  onValueChange: (value: string) => void;
  onDragEnter?: (event: React.DragEvent) => void;
  children: ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={onValueChange} className="min-w-0 gap-0">
      <div className={cn(k.band, "px-6")}>
        <h2 className={k.bandTitle}>{title}</h2>
      </div>
      <div className="flex flex-1 flex-col p-6 pb-5 max-sm:p-4.5">
        <BoxFrame invalid={invalid} onDragEnter={onDragEnter} className="flex-1">
          <TabList
            aria-label={label}
            className="flex self-stretch rounded-none! border-b border-field-line bg-transparent p-1.5"
          >
            {tabs.map(({ value, text, warm }) => (
              <Tab
                key={value}
                value={value}
                className="aria-selected:ring-field-line max-sm:flex-1"
                onFocus={warm}
                onPointerEnter={warm}
              >
                {text}
              </Tab>
            ))}
          </TabList>
          {children}
        </BoxFrame>
      </div>
    </Tabs>
  );
}
