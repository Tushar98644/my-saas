import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our own shadows (globals.css); without this a later one would not replace an earlier one.
const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: ["line", "button", "button-hover", "edge", "lift", "pop"] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function pluralize(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
