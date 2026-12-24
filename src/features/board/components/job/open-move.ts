import { NARROW } from "../ui/sheet";

export function openMove(was: string | null, id: string | null) {
  if (!was === !id) return null;
  if (!window.matchMedia(NARROW).matches) return "job";
  return id ? "push" : "pop";
}
