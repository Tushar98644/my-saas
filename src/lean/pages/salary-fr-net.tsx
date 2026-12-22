/** @jsxImportSource @/lean */
// France's monthly pay pages: the month's gross pay in net, for a non-cadre and a cadre, before and after income
// tax at the taux neutre (src/features/salaries/lib/fr-net.ts).
import { money } from "@/features/salaries/lib/amount-copy";
import type { PayAmount } from "@/features/salaries/lib/amounts";
import { frNet } from "@/features/salaries/lib/fr-net";
import {
  FR_NET_WORDS,
  FR_STATUSES,
  frNetNoteValues,
  frPercent,
} from "@/features/salaries/lib/fr-net-copy";
import { fmt } from "@/i18n/fmt";
import { Note, Section, Table } from "./salary-parts";
import { PaySourceLine } from "./salary-source";

const euros = (value: number) => money(value, "fr", false);

export function FrNetTable({ item }: { item: PayAmount }) {
  const words = FR_NET_WORDS.section;
  const rate = (status: (typeof FR_STATUSES)[number]) =>
    frPercent(frNet(item.amount, status).rate, 1);
  return (
    <Section title={fmt(words.title, { amount: euros(item.amount) })} intro={words.intro}>
      <Table
        head={words.head}
        rows={FR_STATUSES.map((status) => {
          const { net, afterTax, tauxNeutre } = frNet(item.amount, status);
          const after = `${euros(afterTax)} (${frPercent(tauxNeutre)})`;
          return [words.rows[status], euros(net), euros(net * 12), after];
        })}
      />
      <Note>{fmt(words.rates, { nonCadre: rate("nonCadre"), cadre: rate("cadre") })}</Note>
      <Note>{fmt(words.note, frNetNoteValues(euros))}</Note>
      <Note>{words.public}</Note>
      <PaySourceLine locale="fr" item={item} />
    </Section>
  );
}
