import {
  COMPANY_PAGE_PATTERN,
  IN_PAGE_PATTERNS,
  LEAN_LANGS,
  LISTED_LINKS,
  NEVER_AHEAD,
} from "./paths";

// Only pages that are the same for everyone: each fetch is a request, lost without a click.
const rules = (never: string) => {
  const plain = [
    { href_matches: "/*" },
    {
      not: {
        href_matches: [`{/:lang(en|${LEAN_LANGS})}?/:part(${never}){/*}?`, "/*\\?(.+)", "/*.*"],
      },
    },
  ];
  return {
    prefetch: [
      {
        where: {
          and: [...plain, { not: { selector_matches: `${NEVER_AHEAD}, ${LISTED_LINKS}` } }],
        },
        eagerness: "moderate",
      },
      {
        where: {
          and: [
            ...plain,
            { selector_matches: LISTED_LINKS },
            { not: { selector_matches: NEVER_AHEAD } },
          ],
        },
        eagerness: "conservative",
      },
    ],
  };
};

const PRIVATE = "api|auth|account|login|extension";
export const PREFETCH_RULES = rules(PRIVATE);
// ./app/switch.ts fetches these itself: asked for here too, it would be two requests.
export const IN_PAGE_PREFETCH_RULES = {
  prefetch: PREFETCH_RULES.prefetch.map(({ where, eagerness }) => ({
    where: {
      and: [...where.and, { not: { href_matches: [...IN_PAGE_PATTERNS, COMPANY_PAGE_PATTERN] } }],
    },
    eagerness,
  })),
};
const APP_PREFETCH_RULES = rules(`${PRIVATE}|dashboard|studio`);
// By script: a phone, which has no hover, would take the rule as leave to fetch every link shown.
const script = (rules: object) =>
  `if(matchMedia("(hover:hover)").matches){let s=document.createElement("script");s.type="speculationrules";s.text=${JSON.stringify(JSON.stringify(rules))};document.head.append(s)}`;
export const PREFETCH_SCRIPT = script(PREFETCH_RULES);
export const IN_PAGE_PREFETCH_SCRIPT = script(IN_PAGE_PREFETCH_RULES);
export const APP_PREFETCH_SCRIPT = script(APP_PREFETCH_RULES);
