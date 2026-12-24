// A link the user opens themselves: Otto never reads LinkedIn.

const LEGAL_SUFFIX =
  /[,\s]+(?:&\s*)?(?:inc|llc|llp|ltd|limited|(?:pvt|private)\s+(?:ltd|limited)|pvt|pte|gmbh|kg|corp|corporation|co|plc|ag|sa|sas|sarl|sl|spa|srl|sro|bv|nv|pty|oy|oyj|ab|as|asa|aps|kk)\.?$/i;
const TRAILING_ASIDE = /\s*\([^()]*\)$/;
const DOTTED_SUFFIX = /(?<![\p{L}\p{N}.])(?:\p{L}\.){2,}$/u;

function searchName(company: string): string {
  let name = company.trim();
  for (;;) {
    const next = name
      .replace(TRAILING_ASIDE, "")
      .replace(DOTTED_SUFFIX, (dotted) => dotted.replace(/\./g, ""))
      .replace(LEGAL_SUFFIX, "")
      .trim();
    if (!next || next === name) return name;
    name = next;
  }
}

export function linkedInCompanyUrl(company: string): string {
  return `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(searchName(company) || company)}`;
}
