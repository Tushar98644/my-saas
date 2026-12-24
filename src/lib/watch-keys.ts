// Text boxes match :focus-visible on a click too, so the root says when the Tab key is in use (`keys:` in globals.css).
export function watchKeys(): void {
  const root = document.documentElement;
  const show = ({ key }: KeyboardEvent) => {
    if (key === "Tab") root.dataset.keys = "";
  };
  addEventListener("keydown", show, true);
  addEventListener("pointerdown", () => delete root.dataset.keys, true);
}
