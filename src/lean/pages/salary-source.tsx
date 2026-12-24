/** @jsxImportSource @/lean */
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { PayAmount } from "@/features/salaries/lib/amounts";
import { Note } from "./salary-parts";

type PaySource = { checked: string; name: string; href?: string };

// `checked`: the day the tables in src/features/salaries/lib were checked, never the build day.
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
// Named, not linked: its address is too long for the page's 9 KB budget.
const ES: PaySource = { checked: "2026-12-15", name: "Agencia Tributaria" };

const WORDS: Partial<Record<Locale, { updated: string; source: string }>> = {
  en: { updated: "Updated", source: "Source:" },
  es: { updated: "Actualizado el", source: "Fuente:" },
  "pt-BR": { updated: "Atualizado em", source: "Fonte:" },
  fr: { updated: "Mis à jour le", source: "Source :" },
};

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
