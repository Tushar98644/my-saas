import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { fmt } from "@/i18n/format";
import { SEO_LIMITS } from "@/lib/seo/limits";
import type { PayAmount } from "./amounts";
import { frNet, FR_NET_2026, type FrStatus } from "./fr-net";

// France's monthly pay pages answer "2200 brut en net" first (src/features/salaries/lib/fr-net.ts), and keep the hourly pay.
export const FR_NET_WORDS = {
  question: "{amount} brut, combien en net ?",
  title: "{amount} brut en net : {net} net par mois",
  answer:
    "{amount} brut par mois font environ {net} net pour un salarié non-cadre du privé et {netCadre} pour un cadre, soit {hour} brut de l'heure.",
  description:
    "{amount} brut font {net} net par mois ({netYear} par an) pour un non-cadre du privé, {netCadre} pour un cadre, en 2026. Taux horaire : {hour} brut.",
  section: {
    title: "{amount} brut en net en 2026",
    intro:
      "Estimation pour un salarié du privé à temps plein, avec les taux de cotisations 2026 de l'Urssaf.",
    head: ["Statut", "Net par mois", "Net par an", "Après impôt au taux neutre"],
    rows: { nonCadre: "Non-cadre", cadre: "Cadre" } satisfies Record<FrStatus, string>,
    rates:
      "Cotisations salariales : {nonCadre} du brut pour un non-cadre, {cadre} pour un cadre, qui paie en plus l'Apec et la CSG sur la prévoyance de l'employeur.",
    note: "Calcul avec le plafond de la Sécurité sociale 2026 ({pmss} par mois), une mutuelle de {mutuelle} par mois payée à moitié par l'employeur et, pour un cadre, la prévoyance de 1,50 % à la charge de l'employeur. Le taux neutre est le taux de prélèvement à la source appliqué quand l'employeur n'a pas ton taux personnalisé.",
    public:
      "Fonction publique : pas de taux unique. La retenue pour pension (11,10 %) ne porte que sur le traitement indiciaire et les primes ont leur propre retenue, donc le net dépend de la part des primes.",
  },
} as const;

export const FR_STATUSES: readonly FrStatus[] = ["nonCadre", "cadre"];

const percent = (digits: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: 1,
  });

export const frPercent = (value: number, digits = 0) => percent(digits).format(value);

// A page's title, h1, answer and description, in the shape amountMeta returns (src/features/salaries/lib/amount-copy.ts).
export function frNetMeta(
  item: PayAmount,
  values: { amount: string; hour: string },
  euros: (value: number) => string,
) {
  const words = FR_NET_WORDS;
  const nonCadre = frNet(item.amount, "nonCadre");
  const all = {
    ...values,
    net: euros(nonCadre.net),
    netYear: euros(nonCadre.net * 12),
    netCadre: euros(frNet(item.amount, "cadre").net),
  };
  const title = fmt(words.title, all);
  return {
    question: fmt(words.question, all),
    title,
    absoluteTitle: `${title}${TITLE_SUFFIX}`.length > SEO_LIMITS.title,
    description: fmt(words.description, all),
    answer: fmt(words.answer, all),
  };
}

export const frNetNoteValues = (euros: (value: number) => string) => ({
  pmss: euros(FR_NET_2026.pmss),
  mutuelle: euros(FR_NET_2026.mutuelle),
});
