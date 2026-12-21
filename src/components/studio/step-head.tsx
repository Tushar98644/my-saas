import { picture } from "@/lib/pictures";
import type { ReactNode } from "react";
import { OttoMark } from "@/components/site/otto-mark";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";
import s from "./step-head.module.css";

export type OttoWordsProps = {
  message: ReactNode;
  // The numbers behind what Otto says, each on its own small label.
  tags?: readonly string[];
  live?: boolean;
  children?: ReactNode;
};

export function OttoWords({ message, tags = [], live = true, children }: OttoWordsProps) {
  return (
    <div className={s.words}>
      <span aria-hidden className={s.face}>
        <OttoMark className="size-7" />
      </span>
      <div className={s.say}>
        <span className="sr-only">{BRAND.mascotName}: </span>
        <p
          aria-live={live ? "polite" : undefined}
          aria-atomic={live ? true : undefined}
          className={s.message}
        >
          {message}
        </p>
        {tags.length > 0 ? (
          <ul role="list" className={s.tags}>
            {tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        ) : null}
        {children ? <div className={s.keys}>{children}</div> : null}
      </div>
    </div>
  );
}

export type StepHeadProps = OttoWordsProps & {
  // One of the pen drawings in public/board/tools.
  art: string;
  paint: "sky" | "iris" | "blue";
  className?: string;
};

// What every step of the studio opens with: Otto's words on the step's own soft colour, beside its drawing.
export function StepHead({ art, paint, className, ...words }: StepHeadProps) {
  return (
    <div className={cn(s.head, s[paint], className)}>
      <OttoWords {...words} />
      {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
      <img
        src={picture(`/board/tools/${art}.webp`)}
        width={320}
        height={368}
        alt=""
        decoding="async"
      />
    </div>
  );
}

// Otto's face on a white disc, for the one button that hands him the work.
export function OttoDisc() {
  return (
    <span aria-hidden className={s.disc}>
      <OttoMark className="size-6" />
    </span>
  );
}
