/** @jsxImportSource @/lean */
// France's monthly pay pages: the month's gross pay in net, for a non-cadre and a cadre, before and after income
// tax at the taux neutre (src/features/salaries/lib/fr-net.ts).
import { fmt } from "@/i18n/format";
import { money } from "@/features/salaries/lib/amount-copy";
import type { PayAmount } from "@/features/salaries/lib/amounts";
import { frNet } from "@/features/salaries/lib/fr-net";
import {
  FR_NET_WORDS,
  FR_STATUSES,
  frNetNoteValues,
  frPercent,
} from "@/features/salaries/lib/fr-net-copy";

const euros = (value: number) => money(value, "fr", false);

export function FrNetTable({ item }: { item: PayAmount }) {
  const words = FR_NET_WORDS.section;
  const pay = Object.fromEntries(
    FR_STATUSES.map((status) => [status, frNet(item.amount, status)]),
  ) as Record<(typeof FR_STATUSES)[number], ReturnType<typeof frNet>>;
  return (
    <section class="f g1">
      <div>
        <h2>{fmt(words.title, { amount: euros(item.amount) })}</h2>
        <p>{words.intro}</p>
        <p>
          {fmt(words.rates, {
            nonCadre: frPercent(pay.nonCadre.rate, 1),
            cadre: frPercent(pay.cadre.rate, 1),
          })}
        </p>
      </div>
      <div>
        <table>
          <tr>
            {words.head.map((head) => (
              <th>{head}</th>
            ))}
          </tr>
          {FR_STATUSES.map((status) => (
            <tr>
              <td>{words.rows[status]}</td>
              <td>{euros(pay[status].net)}</td>
              <td>{euros(pay[status].net * 12)}</td>
              <td>
                {euros(pay[status].afterTax)} ({frPercent(pay[status].tauxNeutre)})
              </td>
            </tr>
          ))}
        </table>
        <p>{fmt(words.note, frNetNoteValues(euros))}</p>
        <p>{words.public}</p>
      </div>
    </section>
  );
}
