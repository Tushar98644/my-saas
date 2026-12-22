import { safeNextPath } from "@/features/account/components/sign-in/next-path";

export function isWithin(pathname: string, section: string): boolean {
  return pathname === section || pathname.startsWith(`${section}/`);
}

export function requestedPathWithin(value: string | null | undefined, section: string): string {
  const path = safeNextPath(value, section);
  return isWithin(path.split(/[?#]/, 1)[0] ?? "", section) ? path : section;
}
