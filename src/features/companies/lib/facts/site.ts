import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { registrable } from "./domain";
import { attr, inside, metaContent, titleOf, type Doc, type El, type Text } from "./html";
import {
  compact,
  coreName,
  founderRole,
  mentions,
  personName,
  profileUrl,
  sameName,
} from "./names";
import type { Founder } from "./types";

// What a company's own pages say, read strictly: structured data, and people whose card holds one name and a role
// that is only a founder's role. No prose is kept.

const MAX_FOUNDERS = 6;
const MAX_MENTIONS = 200;
const MAX_PAGES = 3;

type Node = Record<string, unknown>;
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null;
const textOf = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : value ? [value] : []);

function organizations(doc: Doc, company: string): Node[] {
  const out: Node[] = [];
  const walk = (value: unknown, depth: number) => {
    if (Array.isArray(value)) return value.forEach((item) => walk(item, depth));
    if (!isNode(value) || depth > 3) return;
    const types = listOf(value["@type"]).map(textOf);
    if (
      types.some((type) =>
        /^(?:Organization|Corporation|LocalBusiness|OnlineBusiness)$/.test(type),
      ) &&
      [value.name, value.legalName, value.alternateName]
        .flatMap(listOf)
        .some((n) => sameName(textOf(n), company))
    )
      out.push(value);
    for (const key of ["@graph", "publisher", "mainEntity", "about"]) walk(value[key], depth + 1);
  };
  doc.jsonLd.forEach((value) => walk(value, 0));
  return out;
}

// Whether this home page says it is the company's.
export function isCompanySite(doc: Doc, company: string): boolean {
  return (
    organizations(doc, company).length > 0 ||
    [
      titleOf(doc),
      metaContent(doc, "og:site_name"),
      metaContent(doc, "og:title"),
      metaContent(doc, "application-name"),
    ].some((text) => text !== "" && mentions(text, company))
  );
}

// By the last part of the address: "/password-management" is a product.
const PAGES: [RegExp, number][] = [
  [/^(?:our-|the-|meet-the-)?(?:co-?)?founders?$|^(?:gruender|fondateurs|fundadores)$/, 0],
  [
    /^(?:our-|the-|meet-the-|meet-our-|about-|das-|notre-|ons-|il-)?team$|^(?:notre-|l-)?equipe$|^(?:nuestro-)?equipo$|^nossa-equipe$|^teamet$/,
    1,
  ],
  [
    /^(?:our-|the-)?(?:leadership|management|executives?|leaders)(?:-team)?$|^(?:executive|management)-team$/,
    2,
  ],
  [
    /^(?:about(?:-[a-z]{2,20}){0,2}|who-we-are|our-story|(?:ueber|uber|%c3%bcber)-uns|(?:a-)?propos(?:-de-nous)?|qui-sommes-nous|(?:sobre-)?nosotros|sobre(?:-nos)?|quienes-somos|quem-somos|chi-siamo|om-(?:oss|os|foretaget)|over-ons|om)$/,
    3,
  ],
  [
    /^(?:company|our-company|story|people|our-people|das-unternehmen|unternehmen|entreprise|empresa|azienda|history|our-history|mission|our-mission)$/,
    4,
  ],
];

// The site's own careers page, linked from its home page.
export function careersPage(doc: Doc, home: URL): URL | null {
  for (const { href } of doc.links)
    try {
      const url = new URL(href, home);
      if (
        /^https?:$/.test(url.protocol) &&
        registrable(url.hostname) === registrable(home.hostname) &&
        /(?:^|[/.])(?:careers?|jobs|join-us|work-with-us)(?:[/.]|$)/i.test(
          url.hostname + url.pathname,
        )
      )
        return url;
    } catch {
      // Not an address.
    }
  return null;
}

// The site's own founders, team, leadership and about pages, linked from its home page.
export function aboutPages(doc: Doc, home: URL): URL[] {
  const found = new Map<string, { url: URL; rank: number }>();
  for (const { href } of doc.links) {
    let url: URL;
    try {
      url = new URL(href, home);
    } catch {
      continue;
    }
    url.hash = "";
    url.search = "";
    const path = url.pathname
      .toLowerCase()
      .replace(/_/g, "-")
      .replace(/\.html?$/, "");
    if (!/^https?:$/.test(url.protocol) || registrable(url.hostname) !== registrable(home.hostname))
      continue;
    if (path.split("/").filter(Boolean).length > 3) continue;
    if (
      /blog|news|press|product|solution|customer|case|career|job|legal|docs|event|\.(?:pdf|jpe?g|png)$/.test(
        path,
      )
    )
      continue;
    const last = path.split("/").filter(Boolean).at(-1) ?? "";
    const rank = PAGES.find(([pattern]) => pattern.test(last))?.[1];
    if (rank !== undefined && !found.has(url.href)) found.set(url.href, { url, rank });
  }
  // A menu drawn by a script links to nothing: the two usual addresses.
  if (found.size === 0) return ["/about", "/team"].map((page) => new URL(page, home));
  return [...found.values()]
    .sort((a, b) => a.rank - b.rank || a.url.pathname.length - b.url.pathname.length)
    .slice(0, MAX_PAGES)
    .map(({ url }) => url);
}

// Other people's founders: customers, investors, advisors, boards, portfolios, past staff.
const OTHERS =
  /testimonial|quote|review|customer|client|investor|advis[eo]r|backe[dr]|angel|portfolio|case.stud|alumni|partner|loved by|trusted[ -]by|board of|what .* sa(?:y|id)|former|in memor/i;
const OURS =
  /^(?:(?:meet|our|the|about|leadership|management|founding|executive|core|das|unser|notre)\s+)*(?:team|(?:co-?)?founders?|leadership|leaders|people|management|équipe|gründer)(?:\s+team)?$/i;
const FOUNDER =
  /found(?:er|ed)|(?:started|established|created) .{0,40}\bby\b|gr(?:ü|ue)nde|fond(?:at|é)|funda[od]|grunda[rd]|grundl[aæ]g|grunnl[ae]g|stift(?:er|et)|oprichter|opgericht/i;
// How far a team section reaches on a home page, in pieces of text.
const TEAM_TEXTS = 80;
// The other titles in a team list.
const JOB =
  /\b(?:C[A-Z]O|chief|officer|head|vp|vice|director|manager|engineer|president|partner|prokurist)\b|leiter/i;
const contextOf = (el: El) =>
  `${attr(el.attrs, "class")} ${attr(el.attrs, "id")} ${attr(el.attrs, "aria-label")}`;
const headingOver = (node: Text): El | null => {
  for (let el: El | null = node.parent; el; el = el.parent) if (/^h[1-6]$/.test(el.tag)) return el;
  return null;
};

// A first name or a surname alone.
const HALF = /^\p{Lu}[\p{L}'’-]+$/u;
const inMenu = (node: Text): boolean => {
  for (let el: El | null = node.parent; el; el = el.parent)
    if (/^(?:nav|footer)$/.test(el.tag)) return true;
  return false;
};

// Whether these people are another company's; on the home page, which quotes many, whether the text is not under a
// heading that says "our team".
function isOthers(doc: Doc, node: Text, at: number, home: boolean): boolean {
  for (let el: El | null = node.parent; el; el = el.parent)
    if (
      el.tag === "blockquote" ||
      (el.tag !== "body" && el.tag !== "html" && OTHERS.test(contextOf(el)))
    )
      return true;
  for (let i = at - 1; i >= 0; i--) {
    const { text } = doc.texts[i]!;
    if (home && (at - i > TEAM_TEXTS || OTHERS.test(text))) return true;
    if (!headingOver(doc.texts[i]!)) continue;
    if (personName(text) || founderRole(text, "") || (home && JOB.test(text))) continue;
    return OTHERS.test(text) || (home && !OURS.test(text));
  }
  return home;
}

// The texts of an element that holds text number `at`: they stand in a row, as the page does.
function textsIn(doc: Doc, el: El, at: number): Text[] {
  let from = at;
  while (from > 0 && inside(doc.texts[from - 1]!, el)) from--;
  let to = at + 1;
  while (to < doc.texts.length && inside(doc.texts[to]!, el)) to++;
  return doc.texts.slice(from, to);
}

const TITLE = String.raw`(?:(?:Dr|Prof|Sir)\.?\s+)*`;
const WORD = String.raw`(?:(?:\p{Lu}\.){1,2}|\p{Lu}(?:[\p{L}'’-]*\p{L})?)`;
const PERSON = String.raw`${TITLE}${WORD}(?:\s+(?:(?:de|van|von|der|den|del|la|le|di|da)\s+){0,2}${WORD}){1,3}`;
const AND = String.raw`\s*,\s*(?:(?:and|und|et|och|og|&)\s+)?|\s+(?:and|und|et|y|e|och|og|en)\s+|\s*&\s*`;
const PEOPLE = String.raw`${PERSON}(?:(?:${AND})${PERSON}){0,5}`;
const COFOUNDER = String.raw`(?:[Cc]o[ -]?)?[Ff]ounders?`;
const OFFICE = String.raw`(?:CEO|CTO|COO|CPO|CFO|CSO|[Pp]resident|[Cc]hair(?:man|woman)?|[Cc]hief [A-Z][a-z]+ Officer|[Mm]anaging [Dd]irector)`;
const ROLE = String.raw`(?:${OFFICE}(?:,| and| &)\s+)?${COFOUNDER}(?:(?:,| and|,? &)\s+${OFFICE}){0,2}`;
// The end of a whole word, and what may follow the last name: "founded by Goldman Sachs veterans" names nobody.
const WHOLE = String.raw`(?![\p{L}'’-]|\.\p{L})`;
const END = String.raw`${WHOLE}(?=\s*(?:$|[.,;:()–—!]|(?:in|with|who|to|as|at|on|after|while|because|when|and|both|out|from|over|under|during|i|et|och|og|und|qui|som)\b))`;
// "by industry veterans, A and B", but not "by researchers at Carnegie Mellon".
const WHOSE = String.raw`(?:(?:\p{Ll}[\p{Ll}-]*\s+){0,5}\p{Ll}[\p{Ll}-]*(?<!(?<!\p{L})(?:at|from|of|in|with|by|for|and|the|a|an)),?\s+)?`;

const JOINED = /\s(?:and|und|et|y|e|och|og|en)\s|&/;
// "Ada Lovelace, Grace Hopper and Alan Turing": all of them, or nobody when one is no person. "Ada Lovelace, Acme"
// without an "and" is one person and something else.
function peopleIn(list: string): string[] {
  const parts = list.split(new RegExp(AND)).filter(Boolean);
  const listed = parts.length < 2 || JOINED.test(list);
  // "When Ada Lovelace": its first word may only start the sentence.
  const names = (listed ? parts : parts.slice(0, 1)).map(
    (part, at) => personName(part) ?? (at === 0 ? personName(part.replace(/^\S+\s/, "")) : null),
  );
  return names.every((name) => name !== null) ? names : [];
}

// Founders in a sentence about this company: "Acme was founded in 2012 by A and B", "A is the co-founder and CEO of
// Acme", "A founded Acme", and on its own pages "we were founded by A" and "our founder, A".
export function foundersSaid(
  text: string,
  company: string,
  own: boolean,
): { name: string; role: string }[] {
  if (!FOUNDER.test(text)) return [];
  // Its whole name: "Acme Foundation" and "New Acme" are others.
  const names = [...new Set([company, coreName(company)])].map(escaped).join("|");
  const us = `(?<![\\p{L}\\p{N}]|(?!(?:The|At|In|Since|When)\\s)\\p{Lu}\\p{L}{1,20}\\s)(?:${names})(?![\\p{L}\\p{N}]|\\s+(?!Inc|LLC|Ltd|GmbH|AB)\\p{Lu})`;
  const when = String.raw`(?:\s+(?:in|on|back in)\s+[^.,;]{4,30}?)?,?`;
  const start = String.raw`(?:^|[.!?:]\s+)`;
  const out = new Map<string, string>();
  const read = (pattern: string) => {
    for (const { groups } of text.matchAll(new RegExp(pattern, "gu"))) {
      const said = founderRole(
        (groups!.role ?? "Founder").replace(/founders/i, "founder"),
        company,
      );
      if (!said) continue;
      // One founder's title is the nearest name's: "founder and CEO A and B, an investor".
      const role = groups!.role && !/founders/i.test(groups!.role) ? groups!.role : "";
      const named = peopleIn(groups!.people!);
      const first = text.indexOf(role) < text.indexOf(groups!.people!);
      for (const name of role ? [named.at(first ? 0 : -1)!].filter(Boolean) : named)
        if (!out.has(name)) out.set(name, said);
    }
  };
  const people = `(?<people>${PEOPLE})`;
  const subject = `${us}(?:,? Inc\\.?)?${own ? `|${start}(?:We|Our company)` : ""}`;
  const founded = "(?:(?:[Cc]o-?)?[Ff]ounded|started|[Ee]stablished|[Cc]reated)";
  read(`(?:${subject})\\s+(?:was|were)\\s+${founded}${when}\\s+by\\s+${WHOSE}${people}${END}`);
  read(
    `${people}(?:,|\\s+is|\\s+\\(|\\s+[–—-])?\\s+(?:the |our |a )?(?<role>${ROLE})\\s+(?:of|at)\\s+${us}`,
  );
  read(
    `(?<!(?:\\sand|&|(?<!\\d),|\\p{Lu}[\\p{Ll}.][\\p{L}.]*)\\s+)(?<!\\p{L})${people}\\s+(?:co-?)?founded\\s+${us}`,
  );
  read(`${us}(?:['’]s)?\\s+(?<role>${ROLE}),?\\s+${people}${WHOLE}`);
  if (own) {
    read(`[Oo]ur\\s+(?<role>${ROLE}),?\\s+${people}${WHOLE}`);
    // Not with a comma: "Co-founder and CEO, Some Company".
    read(`${start}(?:The )?(?<role>${ROLE})\\s+${people}${WHOLE}`);
    read(
      `${start}[Ff]ounded${when}\\s+by\\s+${WHOSE}${people}${END}(?=[^.!?]*(?:${us}|(?<!\\p{L})(?:[Ww]e|[Oo]ur)(?!\\p{L})))`,
    );
    // The same in Nordic languages, French, Dutch, Spanish, Portuguese, Italian and German.
    read(
      `(?:grundades|grundad|grundlagt|stiftet|grunnlagt|fondée?|créée?|opgericht|fundad[ao]|creada|fondata)(?:\\s+[^.,;]{2,25}?)?\\s+(?:av|af|par|door|por|da)\\s+${people}${END}`,
    );
    read(`von\\s+${people}\\s+gegründet`);
    read(`${people},\\s+our\\s+(?<role>${ROLE})(?=\\s*(?:$|[.,;:()–—]))`);
  }
  return [...out].map(([name, role]) => ({ name, role }));
}

const QUOTE = /^["“«„].{40,}|.{40,}["”»“]$/;
const INLINE = new Set("a abbr b br em i mark small span strong sub sup u".split(" "));
const blockOf = (node: Text): El => {
  let el = node.parent;
  for (let up = 0; up < 6 && el.parent && INLINE.has(el.tag); up++) el = el.parent;
  return el;
};

// One person once ("Mike" and "Michael J. Dwyer" too): a fuller role or a link seen later completes what was read first.
function merge<T extends Founder>(out: Map<string, T>, founder: T): void {
  const words = founder.name.split(" ");
  const key = compact(`${words.at(-1)} ${words[0]!.slice(0, 2)}`);
  const before = out.get(key);
  if (!before) return void out.set(key, founder);
  if (founder.role.length > before.role.length) before.role = founder.role;
  if (!before.profile && founder.profile) before.profile = founder.profile;
}

// The founders a company's pages name, its home page first, each with the page that named them first.
export function siteFounders(
  docs: readonly { url: string; doc: Doc }[],
  company: string,
): (Founder & { url: string })[] {
  const out = new Map<string, Founder & { url: string }>();
  for (const [at, { url, doc }] of docs.entries())
    for (const founder of foundersOn(doc, company, at === 0)) merge(out, { ...founder, url });
  return [...out.values()];
}

// The people this page names as founders. One card (the smallest element around the role that holds a name) must
// hold exactly one name; a page that is ambiguous anywhere it matters gives nobody there. home: the home page often
// quotes other companies' founders, so there only a team section, structured data or the company's name counts.
export function foundersOn(doc: Doc, company: string, home = false): Founder[] {
  const out = new Map<string, Founder>();
  const add = (name: string, role: string, card: El | null) => {
    if (sameName(name, company)) return;
    const links = new Set<string>();
    if (card)
      for (const { href, el } of doc.links)
        if (inside(el, card)) {
          const profile = profileUrl(href);
          if (profile) links.add(profile);
        }
    const all = [...links];
    const linkedin = all.filter((link) => link.includes("linkedin.com"));
    const profile =
      linkedin.length === 1
        ? linkedin[0]
        : linkedin.length === 0 && all.length === 1
          ? all[0]
          : undefined;
    merge(out, { name, role, ...(profile ? { profile } : {}) });
  };
  // "Co-founder of Acme" is Acme's wherever it stands, a quote on the home page included.
  const others = (node: Text, at: number) =>
    !mentions(node.text, company) && isOthers(doc, node, at, home);
  const said = (node: Text) => FOUNDER.test(node.text) && node.text.length <= 140;
  // A page that says it this often lists other companies' founders, and each one costs a search of the page.
  const often = doc.texts.filter(said).length > MAX_MENTIONS;
  doc.texts.forEach((node, at) => {
    if (often || !said(node)) return;
    // "Founders" as a heading: the names under it, up to the next heading as large.
    const heading = headingOver(node);
    if (heading && /^(?:(?:meet|our|the)\s+)*(?:co-?)?founders$/i.test(node.text)) {
      if (isOthers(doc, node, at, false)) return;
      const under = new Map<string, { role: string; card: El | null }>();
      let last = "";
      for (const text of doc.texts.slice(at + 1, at + TEAM_TEXTS)) {
        if (inMenu(text)) break;
        const role = founderRole(text.text, company);
        if (role && last) under.get(last)!.role = role;
        if (role) continue;
        if (text.text.length < 40 && OTHERS.test(text.text)) break;
        const next = headingOver(text);
        const name = personName(text.text) ?? personName(text.text.split(/[,–—|]/)[0]!);
        const names = JOINED.test(text.text) ? peopleIn(text.text) : name ? [name] : [];
        if (next && (next.tag <= heading.tag || names.length === 0)) break;
        for (const one of names) {
          if (!under.has(one)) under.set(one, { role: "Founder", card: text.parent });
          last = one;
        }
      }
      if (under.size <= MAX_FOUNDERS)
        for (const [name, { role, card }] of under) add(name, role, card);
      return;
    }
    // "Ada Lovelace, Co-founder & CEO" in one piece of text.
    const joined = /^([^,–—|:(]+?)\s*(?:,|–|—|\||:|\s-\s|\()\s*(.+?)\)?$/.exec(node.text);
    const joinedName = joined ? personName(joined[1]!) : null;
    if (joined && joinedName) {
      const role = founderRole(joined[2]!, company);
      if (role && !others(node, at)) add(joinedName, role, node.parent);
      return;
    }
    // "Founders: A, B and C", and "A and B" over "Co-founders of Acme".
    if (/founders/i.test(node.text) && node.text.length < 60) {
      const role = founderRole(node.text.replace(/founders/i, "founder"), company);
      const [before, after] = [doc.texts[at - 1]?.text ?? "", doc.texts[at + 1]?.text ?? ""];
      const list = [before, after].map((text) => (JOINED.test(text) ? peopleIn(text) : []));
      if (role && !others(node, at))
        for (const name of list.find((names) => names.length > 1) ?? []) add(name, role, null);
      return;
    }
    const role = founderRole(node.text, company);
    if (!role || inMenu(node) || others(node, at)) return;
    // "Co-founder," goes on in the next piece of text: with another office, this company or another one.
    const next = doc.texts[at + 1]?.text ?? "";
    if (
      /(?:[,@]|\s(?:of|at))$/.test(node.text) &&
      !mentions(next, company) &&
      !founderRole(`Founder, ${next}`, company)
    )
      return;
    // Under a quote stands a customer as often as a founder.
    const quoted = doc.texts.slice(Math.max(0, at - 2), at).some(({ text }) => QUOTE.test(text));
    if (quoted && !mentions(node.text, company)) return;
    let card: El | null = node.parent;
    for (let up = 0; card && up < 7 && card.tag !== "body"; up++, card = card.parent) {
      const texts = textsIn(doc, card, at);
      // "Ada", "Lovelace", "Founder": a name in two pieces, the card's first. Elsewhere it may be the next person's.
      const own = texts.indexOf(node);
      const halves = texts.slice(
        ...(own === 0 ? ([1, 3] as const) : ([Math.max(0, own - 2), own] as const)),
      );
      if (halves.length === 2 && halves.every(({ text }) => HALF.test(text))) {
        const whole = personName(halves.map(({ text }) => text).join(" "));
        if (whole && own === 2) add(whole, role, card);
        return;
      }
      const names = texts.map((text) => personName(text.text)).filter((name) => name !== null);
      if (names.length === 0) continue;
      // "Founder", a name, another title: whose title is which, when a name before them could not be read?
      const after = texts.slice(texts.indexOf(node) + 1);
      const named = after.findIndex((text) => personName(text.text) === names[0]);
      const titled = ({ text }: Text) =>
        text.length < 60 && JOB.test(text) && !founderRole(text, company);
      if (named === 0 && after.slice(1).some(titled)) return;
      // One name, and no second founder's role beside it (a list whose names we could not read), unless the page
      // writes the whole card twice.
      const roles = texts.filter((text) => founderRole(text.text, company));
      if (
        new Set(names).size === 1 &&
        (roles.length === 1 ||
          (roles.length <= names.length && new Set(roles.map(({ text }) => text)).size === 1))
      )
        add(names[0]!, role, card);
      return;
    }
  });
  // Sentences, put together again where links and bold text cut them.
  for (let at = 0; !often && at < doc.texts.length;) {
    const block = blockOf(doc.texts[at]!);
    const from = at;
    let text = "";
    for (; at < doc.texts.length && blockOf(doc.texts[at]!) === block; at++)
      if (text.length < 2_000) text += `${doc.texts[at]!.text} `;
    if (text.length < 2_000 && FOUNDER.test(text)) {
      const people = foundersSaid(text.replace(/\s+(?=[,.;:)’])/g, "").trim(), company, !home);
      if (people.length > 0 && !isOthers(doc, doc.texts[from]!, from, false))
        for (const { name, role } of people) add(name, role, null);
    }
  }
  for (const { name, role, links } of founderData(doc, company, home))
    merge(out, { name, role, ...(links.length === 1 ? { profile: links[0]! } : {}) });
  // A page with more founders than a company has, or with two CEOs, lists other companies' (a fund's, a school's).
  const chiefs = [...out.values()].filter(({ role }) =>
    /(?<!co-)\b(?:CEO|chief executive)/i.test(role),
  );
  return out.size > MAX_FOUNDERS || chiefs.length > 1 ? [] : [...out.values()];
}

// The same in the page's structured data: the company's "founder", by name or by reference, and on its own pages
// people whose job title says so and who work for nobody else.
function founderData(doc: Doc, company: string, home: boolean) {
  const nodes: Node[] = [];
  const walk = (value: unknown, depth: number) => {
    if (Array.isArray(value)) return value.forEach((item) => walk(item, depth));
    if (!isNode(value) || depth > 6 || nodes.length > 2_000) return;
    nodes.push(value);
    for (const [key, inner] of Object.entries(value))
      if (!/^(?:review|author|creator|customer|sponsor)s?$/i.test(key)) walk(inner, depth + 1);
  };
  walk(doc.jsonLd, 0);
  const byId = new Map(
    nodes.filter((node) => textOf(node.name)).map((node) => [textOf(node["@id"]), node]),
  );
  const whole = (value: unknown) =>
    isNode(value) && !value.name ? byId.get(textOf(value["@id"]) || "-") : value;
  const ours = (value: unknown) =>
    (isNode(value) ? [value.name, value.legalName, value.alternateName] : [value])
      .flatMap(listOf)
      .some((name) => sameName(textOf(name), company));
  const out: { name: string; role: string; links: string[] }[] = [];
  const add = (value: unknown, role: string) => {
    const name = personName(textOf(isNode(value) ? value.name : value));
    if (!name || (isNode(value) && listOf(value["@type"]).includes("Organization"))) return;
    const links = isNode(value)
      ? listOf(value.sameAs).flatMap((url) => profileUrl(textOf(url)) ?? [])
      : [];
    out.push({ name, role, links });
  };
  for (const node of nodes) {
    if (ours(node))
      for (const person of [...listOf(node.founder), ...listOf(node.founders)].map(whole))
        add(person, (isNode(person) && founderRole(textOf(person.jobTitle), company)) || "Founder");
    const role = listOf(node["@type"]).includes("Person")
      ? founderRole(textOf(node.jobTitle), company)
      : null;
    const works = listOf(node.worksFor).map(whole);
    if (role && (works.length > 0 ? works.every(ours) : !home)) add(node, role);
  }
  return out;
}

const yearOk = (year: number, now: number) =>
  year >= 1600 && year <= new Date(now).getUTCFullYear();

function country(value: unknown): string {
  const text = textOf(isNode(value) ? value.name : value);
  return (COUNTRY_CODES as readonly string[]).includes(text)
    ? countryName(text)
    : /^\p{Lu}[\p{L} ]{3,40}$/u.test(text)
      ? text
      : "";
}

export type SiteFacts = {
  founded?: { value: number; url: string };
  hq?: { value: string; url: string };
};

// A known city, "Washington, D.C." included.
export const isCity = (name: string): boolean =>
  [name, name.split(",")[0]!].some((part) => citiesNamed(cityKey(part)).length > 0);

// Founding year and headquarters, with the page each was read on, when structured data or else a plain sentence about
// the company itself gives one value.
export function siteFacts(
  pages: readonly { url: string; doc: Doc }[],
  company: string,
  now: number,
): SiteFacts {
  const who = `(?:we|our company|the company|${escaped(company)})`;
  const founded = new RegExp(
    `(?:^|[.!?]\\s+)(?:${who}\\s+(?:was|were)\\s+)?(?:founded|established)\\s+in\\s+((?:1[6-9]|20)\\d\\d)\\b`,
    "gi",
  );
  const based = new RegExp(
    `(?:^|[.!?]\\s+)(?:${who}(?:\\s+(?:is|are)|['’]re)\\s+)?headquartered\\s+in\\s+(\\p{Lu}[\\p{L}.'’ -]{1,30}?)(?:,\\s*(\\p{Lu}[\\p{L} ]{1,24}))?(?=[.,;]|\\s+(?:and|with)\\b|$)`,
    "giu",
  );
  // Value -> the first page that gives it.
  const data = { years: new Map<number, string>(), places: new Map<string, string>() };
  const prose = { years: new Map<number, string>(), places: new Map<string, string>() };
  const note = <T>(map: Map<T, string>, value: T, url: string) => {
    if (!map.has(value)) map.set(value, url);
  };
  for (const { url, doc } of pages) {
    for (const org of organizations(doc, company)) {
      const year = Number(/^\d{4}/.exec(textOf(org.foundingDate))?.[0]);
      if (yearOk(year, now)) note(data.years, year, url);
      const address = listOf(org.address);
      const only = address.length === 1 && isNode(address[0]) ? address[0] : null;
      const city = textOf(only?.addressLocality);
      if (city && isCity(city))
        note(data.places, [city, country(only?.addressCountry)].filter(Boolean).join(", "), url);
    }
    for (const { text } of doc.texts) {
      for (const match of text.matchAll(founded))
        if (yearOk(Number(match[1]), now)) note(prose.years, Number(match[1]), url);
      for (const match of text.matchAll(based))
        if (/^\p{Lu}/u.test(match[1]!) && isCity(match[1]!))
          note(prose.places, [match[1], match[2]].filter(Boolean).join(", "), url);
    }
  }
  const one = <T>(first: Map<T, string>, then: Map<T, string>) => {
    const from = first.size > 0 ? first : then;
    if (from.size !== 1) return undefined;
    const [value, url] = [...from][0]!;
    return { value, url };
  };
  const year = one(data.years, prose.years);
  const hq = one(data.places, prose.places);
  return { ...(year ? { founded: year } : {}), ...(hq ? { hq } : {}) };
}
