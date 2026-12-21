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
import { Table } from "./salary-parts";

const euros = (value: number) => money(value, "fr", false);

export function FrNetTable({ item }: { item: PayAmount }) {
  const words = FR_NET_WORDS.section;
  const rate = (status: (typeof FR_STATUSES)[number]) =>
    frPercent(frNet(item.amount, status).rate, 1);
  return (
    <section class="f g1">
      <div>
        <h2>{fmt(words.title, { amount: euros(item.amount) })}</h2>
        <p>{words.intro}</p>
        <p>{fmt(words.rates, { nonCadre: rate("nonCadre"), cadre: rate("cadre") })}</p>
      </div>
      <div>
        <Table
          head={words.head}
          rows={FR_STATUSES.map((status) => {
            const { net, afterTax, tauxNeutre } = frNet(item.amount, status);
            const after = `${euros(afterTax)} (${frPercent(tauxNeutre)})`;
            return [words.rows[status], euros(net), euros(net * 12), after];
          })}
        />
        <p>{fmt(words.note, frNetNoteValues(euros))}</p>
        <p>{words.public}</p>
      </div>
    </section>
  );
}
