import { flushSync } from "react-dom";

// The movements app/globals.css knows (html[data-move]): a job opening beside its list, and, on a phone, over it and
// away again.
type Move = "job" | "push" | "pop";

// A job opens or closes as one movement: the browser blends the page before `change` into the page after it, so
// nothing jumps, overlaps or shows half done. Browsers without view transitions, and people who asked for less motion,
// get the change at once.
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
