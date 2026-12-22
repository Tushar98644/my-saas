export type Align = "start" | "end";

// Lines a floating panel up with one side of its trigger, at least `gutter` px from the screen's edges.
export function placeSide(panel: HTMLElement, trigger: DOMRect, align: Align, gutter: number) {
  const width = document.documentElement.clientWidth;
  const [side, other] =
    align === "end" ? (["right", "left"] as const) : (["left", "right"] as const);
  const edge = Math.max(gutter, align === "end" ? width - trigger.right : trigger.left);
  panel.style[side] = `${edge}px`;
  panel.style[other] = "auto";
  panel.style.maxWidth = `${width - edge - gutter}px`;
}
