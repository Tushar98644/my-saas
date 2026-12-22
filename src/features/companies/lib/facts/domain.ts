import { compact, coreName } from "./names";

// Which website is the company's own, from its own job posts: a link (or email domain) in a post or a careers page
// on its own address. A domain counts only when it reads like the company's name; site.ts then checks its home page.

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "ac", "gov", "edu", "ne", "or"]);
// Addresses many companies share: never one company's website.
const SHARED =
  /(?:^|\.)(?:greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|recruitee\.com|personio\.(?:de|com)|teamtailor\.com|homerun\.co|pinpointhq\.com|jobvite\.com|gem\.com|myworkdayjobs\.com|myworkdaysite\.com|applytojob\.com|zohorecruit\.\w+|jobscore\.com|careers-page\.com|hirehive\.com|hrmos\.co|softgarden\.io|easycruit\.com|talent-soft\.com|pageuppeople\.com|jobicy\.com|remoteok\.com|himalayas\.app|usajobs\.gov|linkedin\.com|twitter\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|tiktok\.com|github\.(?:com|io)|gitlab\.io|medium\.com|notion\.(?:so|site)|google\.com|goo\.gl|bit\.ly|glassdoor\.\w+|indeed\.com|wikipedia\.org|webflow\.io|wixsite\.com|wordpress\.com|squarespace\.com|myshopify\.com|vercel\.app|netlify\.app|herokuapp\.com|amazonaws\.com|cloudfront\.net|typeform\.com|calendly\.com|gmail\.com|outlook\.com|hotmail\.com)$/;
// Endings many organizations have their own name before ("gjovik.kommune.no"), and site builders.
const SUFFIX =
  /(?:^|\.)(?:kommune\.no|(?:sch|ltd|me|nhs|2day)\.uk|(?:uk|us|eu|co)\.com|uk\.net|asso\.fr|(?:bc|ab|on)\.ca|(?:vic|nsw|qld|catholic)\.edu\.au|(?:canva|negocio|square)\.site|substack\.com|behance\.net|myportfolio\.com|web\.app|godaddysites\.com|carrd\.co|indiamart\.com|alibaba\.com|odoo\.com|dbprimary\.com|linktr\.ee|forms\.gle|(?:t|wa)\.me)$/;

export function registrable(host: string): string | null {
  const labels = host.toLowerCase().replace(/\.$/, "").split(".");
  if (labels.length < 2 || labels.some((label) => !/^[a-z0-9-]{1,63}$/.test(label))) return null;
  if (/^\d+$/.test(labels.at(-1)!)) return null;
  const deep =
    labels.length >= 3 && labels.at(-1)!.length === 2 && SECOND_LEVEL.has(labels.at(-2)!);
  const domain = labels.slice(deep ? -3 : -2).join(".");
  return SHARED.test(domain) || SUFFIX.test(domain) ? null : domain;
}

const AFTER =
  /^(?:hq|app|labs?|inc|ai|io|tech|group|global|health|software|usa|corp|technologies|solutions|games|agency)$/;
const BEFORE = /^(?:get|try|join|use|go|my|we|with|the)$/;

// The company's id on its hiring system helps only when it reads like the name: one agency's board can hold another
// company's jobs.
export const nameHints = (name: string, token: string): string[] => {
  const [whole, id] = [compact(name), compact(token)];
  return id.length >= 4 && (whole.startsWith(id) || id.startsWith(compact(coreName(name))))
    ? [name, token]
    : [name];
};

// 2: the domain is the name; 1: the name with a common extra ("datadoghq", "getharvest") or its first words ("3mg"
// for 3MG Roofing), which only a home page that gives the whole name confirms; 0: neither.
export function domainFits(domain: string, names: readonly string[]): 0 | 1 | 2 {
  const label = domain.split(".")[0]!.replace(/-/g, "");
  const whole = domain.replace(/[.-]/g, "");
  let best: 0 | 1 | 2 = 0;
  for (const name of names)
    for (const want of new Set([compact(name), compact(coreName(name))])) {
      if (want.length < 2) continue;
      // "horizon3.ai" is Horizon3.ai's whole address.
      if (label === want || whole === want) return 2;
      const words = coreName(name).split(/\s+/);
      if (
        label.length >= 3 &&
        words.some((_, n) => n > 0 && compact(words.slice(0, n).join(" ")) === label)
      )
        best = 1;
      if (want.length < 4) continue;
      if (label.startsWith(want) && AFTER.test(label.slice(want.length))) best = 1;
      if (label.endsWith(want) && BEFORE.test(label.slice(0, -want.length))) best = 1;
    }
  return best;
}

export type Candidate = { domain: string; fit: 1 | 2 };

// The one domain these texts (post text, a job page's HTML, apply links) name for the company, or null.
export function companyDomain(
  texts: readonly string[],
  names: readonly string[],
): Candidate | null {
  const seen = new Map<string, number>();
  for (const text of texts) {
    const plain = text.replace(/\\u002[fF]/g, "/").replace(/\\\//g, "/");
    for (const match of plain.matchAll(
      /(?:https?:\/\/|\bwww\.|@)((?:[a-z0-9-]+\.)+[a-z]{2,24})\b/gi,
    )) {
      const domain = registrable(match[1]!);
      if (domain) seen.set(domain, (seen.get(domain) ?? 0) + 1);
    }
  }
  const fits = [...seen]
    .map(([domain, n]) => ({ domain, n, fit: domainFits(domain, names) }))
    .filter((entry): entry is { domain: string; n: number; fit: 1 | 2 } => entry.fit > 0)
    .sort((a, b) => b.fit - a.fit || b.n - a.n || a.domain.length - b.domain.length);
  const best = fits[0];
  return best ? { domain: best.domain, fit: best.fit } : null;
}
