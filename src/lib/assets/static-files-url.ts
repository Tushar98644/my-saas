// Where the pages load the app's own scripts, styles and fonts from (docs/static-files.md); undefined: from the site
// itself. Production only: the bucket lets no other site read them. next.config.ts reads this, so it imports nothing.
export function staticFilesUrl(
  env: Readonly<Record<string, string | undefined>>,
): string | undefined {
  if (env.VERCEL_ENV !== "production") return undefined;
  return env.STATIC_FILES_URL?.trim().replace(/\/+$/, "") || undefined;
}
