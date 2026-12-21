import { picture } from "@/lib/assets/pictures";
import type { ReactNode } from "react";
import { OttoMark } from "@/components/site/otto-mark";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

const PAINTS = {
  sky: "bg-(--paint-sky-soft)",
  iris: "bg-(--paint-iris-soft)",
  blue: "bg-(--paint-blue-soft)",
};

export type OttoWordsProps = {
  message: ReactNode;
  // The numbers behind what Otto says, each on its own small label.
  tags?: readonly string[];
  live?: boolean;
  children?: ReactNode;
};

export function OttoWords({ message, tags = [], live = true, children }: OttoWordsProps) {
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3.5 max-sm:gap-3">
      <span aria-hidden className="grid size-10 flex-none place-items-center rounded-full bg-white">
        <OttoMark className="size-7" />
      </span>
      <div className="min-w-0 flex-1">
        <span className="sr-only">{BRAND.mascotName}: </span>
        <p
          aria-live={live ? "polite" : undefined}
          aria-atomic={live ? true : undefined}
          className="max-w-[64ch] pt-1.75 text-[17px] leading-normal font-medium text-(--ink) max-sm:text-[16px]"
        >
          {message}
        </p>
        {tags.length > 0 ? (
          <ul role="list" className="mt-2.5 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-white px-2.75 text-[13.5px] leading-[26px] font-medium text-(--ink-2) tabular-nums"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        {children ? (
          <div className="mt-4 flex flex-wrap gap-2 max-sm:-ml-13 max-sm:*:flex-auto">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type StepHeadProps = OttoWordsProps & {
  // One of the pen drawings in public/board/tools.
  art: string;
  paint: keyof typeof PAINTS;
  className?: string;
};

// What every step of the studio opens with: Otto's words on the step's own soft colour, beside its drawing.
export function StepHead({ art, paint, className, ...words }: StepHeadProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-5 rounded-[18px] p-4.5 sm:rounded-[20px] sm:pr-7 sm:pl-5.5",
        PAINTS[paint],
        className,
      )}
    >
      <OttoWords {...words} />
      {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
      <img
        src={picture(`/board/tools/${art}.webp`)}
        width={320}
        height={368}
        alt=""
        decoding="async"
        className="-my-2 w-21 flex-none max-sm:hidden"
      />
    </div>
  );
}

// Otto's face on a white disc, for the one button that hands him the work.
export function OttoDisc() {
  return (
    <span
      aria-hidden
      className="-ml-2.5 grid size-8 flex-none place-items-center rounded-full bg-white"
    >
      <OttoMark className="size-6" />
    </span>
  );
}
