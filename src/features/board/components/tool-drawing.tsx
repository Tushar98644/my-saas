import { cn } from "@/lib/utils";
import { picture } from "@/lib/assets/pictures";
import { TOOL_SETS } from "./tool-sets";

type SetName = keyof typeof TOOL_SETS;

// One small pen drawing out of a page's single picture of them all (scripts/assets/drawings/tool-sets.mjs). Give it a width.
export function ToolDrawing<S extends SetName>({
  set,
  art,
  className,
}: {
  set: S;
  art: (typeof TOOL_SETS)[S][number];
  className?: string;
}) {
  const arts: readonly string[] = TOOL_SETS[set];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block [aspect-ratio:130/150] flex-none [background-repeat:no-repeat]",
        className,
      )}
      style={{
        backgroundImage: `url(${picture(`/board/tool-set-${set}.webp`)})`,
        backgroundSize: `${arts.length * 100}% 100%`,
        backgroundPosition: `${(arts.indexOf(art) / (arts.length - 1)) * 100}% 0`,
      }}
    />
  );
}
