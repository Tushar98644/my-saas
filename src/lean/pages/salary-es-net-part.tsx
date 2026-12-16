/** @jsxImportSource @/lean */
// Spain's yearly amount pages (src/lean/pages/salary-amount.tsx): the sueldo neto of that gross year with no
// children (src/lib/pay/es-net.ts), linking the calculator beside it (src/lean/pages/salary-es-net.tsx).
import { money } from "@/lib/pay/amount-copy";
import { esNet2026 } from "@/lib/pay/es-net";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/lib/pay/es-net-words";

export function EsNetSection({ gross }: { gross: number }) {
  const pay = esNet2026({ gross });
  const words = ES_NET_WORDS;
  const eur = (value: number) => money(value, "es", true);
  return (
    <section class="f g1">
      <div>
        <h2>{words.amount.title}</h2>
        <p>{words.amount.intro}</p>
        <p>
          <a href={ES_NET_SLUG}>{words.amount.calc}</a>
        </p>
      </div>
      <dl class="pl">
        <dt>{words.rows.ss}</dt>
        <dd>{eur(pay.ss)}</dd>
        <dt>{words.rows.irpf}</dt>
        <dd>{eur(pay.irpf.tax)}</dd>
        <dt>{words.rows.net}</dt>
        <dd>{eur(pay.net)}</dd>
        <dt>{words.rows.month14}</dt>
        <dd>{eur(pay.month14)}</dd>
      </dl>
    </section>
  );
}
