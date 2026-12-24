// Production only: the bucket lets no other site read them. next.config.ts reads this.
export function staticFilesUrl(
  env: Readonly<Record<string, string | undefined>>,
): string | undefined {
  if (env.VERCEL_ENV !== "production") return undefined;
  return env.STATIC_FILES_URL?.trim().replace(/\/+$/, "") || undefined;
}
