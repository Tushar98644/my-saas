/** @jsxImportSource @/lean */
// The "Updated <date>. Source: <link>." line under a salary amount page's own country's table, on the pages whose numbers
// come from a tax or labour table: the day those tables were last checked against the official source (the same date and
// address the sums cite in src/features/salaries/lib), never the build day, so it moves only when the tables do.
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { PayAmount } from "@/features/salaries/lib/amounts";
import { Note } from "./salary-parts";

type PaySource = { checked: string; name: string; href?: string };

// US take-home: src/features/salaries/lib/us-tax.ts, checked 2026-12-14. France: src/features/salaries/lib/fr-net.ts, checked 2026-12-14.
// Brazil's net line and Spain's sueldo neto: the calculators' own "updated" dates and first tax source. Brazil's
// CLT week on hour and year pages: the 42-hour week guide's date and its amendment.
const US: PaySource = {
  checked: "2026-12-14",
  // Rev. Proc. 2025-32, in Internal Revenue Bulletin 2025-45.
  name: "IRS",
  href: "https://www.irs.gov/irb/2025-45_IRB",
};
const FR: PaySource = {
  checked: "2026-12-14",
  name: "Urssaf",
  href: "https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net",
};
const BR_NET: PaySource = {
  checked: "2026-12-14",
  name: "Receita Federal",
  href: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026",
};
const BR_CLT: PaySource = {
  checked: "2026-12-13",
  name: "Emenda Constitucional 141/2026",
  href: "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc141.htm",
};
// Named, not linked: the Agencia Tributaria's 2026 withholding algorithm (src/features/salaries/lib/es-net.ts) has an address too
// long for the year pages' 9 KB budget, and the sueldo neto calculator they link lists it.
const ES: PaySource = { checked: "2026-12-15", name: "Agencia Tributaria" };

const WORDS: Partial<Record<Locale, { updated: string; source: string }>> = {
  en: { updated: "Updated", source: "Source:" },
  es: { updated: "Actualizado el", source: "Fuente:" },
  "pt-BR": { updated: "Atualizado em", source: "Fonte:" },
  fr: { updated: "Mis à jour le", source: "Source :" },
};

// The table behind a page's figures; null on a page that only converts pay (no tax, no legal week).
function paySourceFor(locale: Locale, item: PayAmount): PaySource | null {
  if (locale === "en") return US;
  if (locale === "fr") return item.period === "month" ? FR : null;
  if (locale === "pt-BR") return item.period === "month" ? BR_NET : BR_CLT;
  if (locale === "es") return item.period === "year" ? ES : null;
  return null;
}

export function PaySourceLine({ locale, item }: { locale: Locale; item: PayAmount }) {
  const source = paySourceFor(locale, item);
  const words = WORDS[locale];
  if (!source || !words) return null;
  const date = formatFor(locale).date(Date.parse(`${source.checked}T00:00:00Z`), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <Note>
      {words.updated} <time datetime={source.checked}>{date}</time>. {words.source}{" "}
      {source.href ? <a href={source.href}>{source.name}</a> : source.name}.
    </Note>
  );
}
