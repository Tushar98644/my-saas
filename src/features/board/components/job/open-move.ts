// How a job shows itself (lib/smoothly.ts): beside the list, or over it where the board is one column. From one open job
// to the next nothing moves, so the words change at once.
import { NARROW } from "../ui/sheet";

export function openMove(was: string | null, id: string | null) {
  if (!was === !id) return null;
  if (!window.matchMedia(NARROW).matches) return "job";
  return id ? "push" : "pop";
}
