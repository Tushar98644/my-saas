/** @jsxImportSource @/lean */
// Brazil's monthly amount pages (src/lean/pages/salary-amount.tsx): the salário líquido of that gross with no
// dependents (src/lib/pay/br-net.ts), linking the calculator beside it (src/lean/pages/salary-net.tsx).
import { money } from "@/lib/pay/amount-copy";
import { brNet2026 } from "@/lib/pay/br-net";
import { BR_NET_WORDS } from "@/lib/pay/br-net-words";
import { SALARY_NET_SLUG } from "./salary-net";

export function NetSection({ gross }: { gross: number }) {
  const pay = brNet2026({ gross });
  const words = BR_NET_WORDS;
  const brl = (value: number) => money(value, "pt-BR", true);
  return (
    <section class="f g1">
      <div>
        <h2>{words.amount.title}</h2>
        <p>{words.amount.intro}</p>
        <p>
          <a href={SALARY_NET_SLUG}>{words.amount.calc}</a>
        </p>
      </div>
      <dl class="pl">
        <dt>{words.rows.gross}</dt>
        <dd>{brl(pay.gross)}</dd>
        <dt>{words.rows.inss}</dt>
        <dd>{brl(pay.inss)}</dd>
        <dt>{words.rows.irrf}</dt>
        <dd>{brl(pay.irrf.tax)}</dd>
        <dt>{words.rows.net}</dt>
        <dd>{brl(pay.net)}</dd>
      </dl>
    </section>
  );
}
