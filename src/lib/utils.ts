import { clsx, type ClassValue } from "clsx";
import { mergeClasses } from "./merge-classes";

export const cn = (...inputs: ClassValue[]) => mergeClasses(clsx(inputs));

export function pluralize(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
