import { IN_PAGE_PATTERNS, LEAN_LANGS, LISTED_LINKS, NEVER_AHEAD } from "./paths";

// The page behind a link is fetched when a mouse rests on it (about 200 ms), so the click shows it at once. Only pages
// that are the same for everyone, at a plain address: each fetch is a request of ours, and one without a click is lost.
const rules = (never: string) => {
  const plain = [
    { href_matches: "/*" },
    {
      not: {
        href_matches: [
          `{/:lang(en|${LEAN_LANGS})}?/:part(${never}){/*}?`,
          // Any query string; files (a feed, a CSV).
          "/*\\?(.+)",
          "/*.*",
        ],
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
// A page that shows the next one itself also fetches it itself (./app/switch.ts): asked for here too, it would be two
// requests.
export const IN_PAGE_PREFETCH_RULES = {
  prefetch: PREFETCH_RULES.prefetch.map(({ where, eagerness }) => ({
    where: { and: [...where.and, { not: { href_matches: IN_PAGE_PATTERNS } }] },
    eagerness,
  })),
};
// Inside the app its own pages are already in the browser (open-view.ts), so only the board's are fetched.
const APP_PREFETCH_RULES = rules(`${PRIVATE}|dashboard|studio`);
// Added by script, since a phone, which has no hover, would take the same rule as leave to fetch links it merely shows.
const script = (rules: object) =>
  `if(matchMedia("(hover:hover)").matches){let s=document.createElement("script");s.type="speculationrules";s.text=${JSON.stringify(JSON.stringify(rules))};document.head.append(s)}`;
export const PREFETCH_SCRIPT = script(PREFETCH_RULES);
export const IN_PAGE_PREFETCH_SCRIPT = script(IN_PAGE_PREFETCH_RULES);
export const APP_PREFETCH_SCRIPT = script(APP_PREFETCH_RULES);
