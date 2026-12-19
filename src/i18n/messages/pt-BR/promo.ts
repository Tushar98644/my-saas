import type { Messages } from "..";
import type { Translation } from "../../types";

// The launch-code line on the pricing page, in Brazilian Portuguese.
export default {
  line: "Código {code}: {deal} {cycles}.",
  deal: {
    percent: "{percent} de desconto no {plans}",
    amount: "{amount} de desconto no {plans}",
  },
  cycles: {
    month: { one: "no seu primeiro mês", other: "nos seus primeiros {count} meses" },
    period: {
      one: "no seu primeiro período de cobrança",
      other: "nos seus primeiros {count} períodos de cobrança",
    },
    always: "em todo pagamento",
  },
  planInterval: {
    "2week": "{plan}, 2 semanas",
    month: "{plan} mensal",
    "3month": "{plan}, 3 meses",
  },
  cap: "No máximo {cap} de desconto por pagamento.",
  newCustomers: "Para novos clientes.",
  existingCustomers: "Para quem já é cliente.",
  noTrial: "Não vale para o teste de {price}.",
  trialOnly: "{plan} só com o teste de {price}.",
  ends: "Termina em {date}.",
} satisfies Translation<Messages["promo"]>;
