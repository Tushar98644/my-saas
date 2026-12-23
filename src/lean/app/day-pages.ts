// next.config.ts reads this too, so its imports are by path.
import { staticFilesUrl } from "../../lib/assets/static-files-url";
import { LEAN_LANGS } from "../paths";

// The board's own pages change once a day, and Vercel bills every read of a page it keeps by its unpacked size. So a
// production build puts them, finished, into the public bucket beside its scripts (docs/light-pages.md "The day's
// pages"), and next.config.ts passes their addresses through to there. The daily run writes them again.
export const DAY_PREFIX = "pages/day/";

// `view` is the page's folder under src/app/[lang]; `built` is where next build leaves it, under .next/server/app.
export type DayPage = { address: string; file: string; built: string; lang: string; view: string };
const VIEWS: Record<string, string> = {
  home: "(site)",
  companies: "(site)/companies",
  salaries: "(site)/salaries",
  map: "(site)/map",
  pricing: "(site)/pricing",
};
// Home first, in every language: the daily run may run out of time.
export const DAY_PAGES: DayPage[] = Object.entries(VIEWS).flatMap(([name, view]) =>
  ["en", ...LEAN_LANGS.split("|")].map((lang) => {
    const rest = name === "home" ? "" : `/${name}`;
    return {
      address: `${lang === "en" ? "" : `/${lang}`}${rest}` || "/",
      file: `${lang}/${name}.html`,
      built: `${lang}${rest}.body`,
      lang,
      view,
    };
  }),
);

// Long lists for search engines and AI apps, the same until the next deploy: up to 1 MB each.
export const DEPLOY_FILES = ["sitemap.xml", "llms.txt", "llms-full.txt"].map((file) => ({
  address: `/${file}`,
  file,
  built: `${file}.body`,
  type: file.endsWith(".xml") ? "application/xml" : "text/plain; charset=utf-8",
}));

// A folder for each deployment, which only ever shows pages made by its own code. Undefined: the site serves them.
export function dayFolder(env: Readonly<Record<string, string | undefined>>): string | undefined {
  const deployment = env.VERCEL_DEPLOYMENT_ID?.trim();
  return staticFilesUrl(env) && deployment ? `${DAY_PREFIX}${deployment}/` : undefined;
}
