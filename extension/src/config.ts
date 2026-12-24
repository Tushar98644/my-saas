declare const __OTTO_ORIGIN__: string | undefined;
declare const __OTTO_DEV__: boolean | undefined;

export const OTTO_ORIGIN: string =
  typeof __OTTO_ORIGIN__ === "string" ? __OTTO_ORIGIN__ : "http://localhost:3314";

export function ottoUrl(path: string): string {
  return `${OTTO_ORIGIN}${path}`;
}

export const PROFILE_TTL_MS = 3 * 60 * 60 * 1000;
export const PENDING_TTL_MS = 6 * 60 * 60 * 1000;
export const OTTO_VISIT_TTL_MS = 2 * 60 * 1000;

// The dev build opens its shadow root for browser tests; the store build keeps it closed.
export const DEV_BUILD: boolean = typeof __OTTO_DEV__ === "boolean" ? __OTTO_DEV__ : true;
