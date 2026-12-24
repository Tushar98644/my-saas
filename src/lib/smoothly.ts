import { flushSync } from "react-dom";

type Move = "job" | "push" | "pop";

export function smoothly(move: Move | null, change: () => void): void {
  if (
    !move ||
    !document.startViewTransition ||
    document.hidden ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return change();
  const root = document.documentElement;
  root.dataset.move = move;
  const moving = document.startViewTransition(() => flushSync(change));
  const done = () => {
    if (last === moving) delete root.dataset.move;
  };
  last = moving;
  // A second movement skips the first, whose promises then fail: nothing is wrong.
  moving.ready.catch(() => {});
  moving.finished.then(done, done);
}
let last: ViewTransition | null = null;
