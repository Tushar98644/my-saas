import { drawGlasses, drawHead, drawMuzzle, drawNose, type DrawOptions } from "./otto-body";
import { drawFace, type Expression } from "./otto-face";

// The head's own box in Otto's 200 x 200 drawing, square and centred on his face.
const FACE_VIEWBOX = "38 6 124 124";
const SMILE: Expression = { eyes: "open", brows: "none", mouth: "smile" };

// Otto's face alone, for small round marks; decorative, so the control around it carries the name.
export function OttoFaceMark({
  size = 40,
  animated = false,
  className,
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  const options: DrawOptions = { animated, themed: true };
  return (
    <svg
      viewBox={FACE_VIEWBOX}
      width={size}
      height={size}
      aria-hidden
      focusable="false"
      className={className}
    >
      {drawHead(options)}
      {drawMuzzle(options)}
      {drawFace(SMILE, options)}
      {drawNose()}
      {drawGlasses()}
    </svg>
  );
}
