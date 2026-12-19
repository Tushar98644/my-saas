import type { Messages } from "..";
import type { Translation } from "../../types";

// The launch-code line on the pricing page, in French.
export default {
  line: "Code {code} : {deal} {cycles}.",
  deal: {
    percent: "{percent} de réduction sur {plans}",
    amount: "{amount} de réduction sur {plans}",
  },
  cycles: {
    month: { one: "pendant ton premier mois", other: "pendant tes {count} premiers mois" },
    period: {
      one: "pendant ta première période de facturation",
      other: "pendant tes {count} premières périodes de facturation",
    },
    always: "sur chaque paiement",
  },
  planInterval: {
    "2week": "{plan}, 2 semaines",
    month: "{plan} mensuel",
    "3month": "{plan}, 3 mois",
  },
  cap: "Au plus {cap} de réduction par paiement.",
  newCustomers: "Pour les nouveaux clients.",
  existingCustomers: "Pour les clients actuels.",
  noTrial: "Pas avec l'essai à {price}.",
  trialOnly: "{plan} uniquement avec l'essai à {price}.",
  ends: "Se termine le {date}.",
} satisfies Translation<Messages["promo"]>;
