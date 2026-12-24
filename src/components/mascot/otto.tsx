import { drawOtto } from "./draw-otto";
import { OttoFrame } from "./otto-frame";
import { OttoNamed } from "./otto-named";
import type { OttoPose } from "./otto-poses";

export { OTTO_POSES, PEEK_EDGE_Y, PLAY_TWICE, type OttoPose } from "./otto-poses";

export type OttoProps = {
  pose?: OttoPose;
  size?: number;
  className?: string;
  title?: string;
  animated?: boolean;
  lively?: boolean;
  settle?: boolean;
  delay?: number;
};

export function Otto({
  pose = "wave",
  size = 160,
  className,
  title,
  animated = true,
  lively = false,
  settle = false,
  delay,
}: OttoProps) {
  const frame = { size, className, delay };
  const drawing = drawOtto(pose, { animated, lively, settle, themed: true });
  if (title === undefined) return <OttoNamed {...frame}>{drawing}</OttoNamed>;
  return (
    <OttoFrame {...frame} title={title}>
      {drawing}
    </OttoFrame>
  );
}
