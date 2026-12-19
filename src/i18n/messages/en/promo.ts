// The launch-code line on the pricing page, built only from what Dodo says about the code.
export default {
  line: "Code {code}: {deal} {cycles}.",
  deal: {
    percent: "{percent} off {plans}",
    amount: "{amount} off {plans}",
  },
  cycles: {
    month: { one: "for your first month", other: "for your first {count} months" },
    period: {
      one: "for your first billing period",
      other: "for your first {count} billing periods",
    },
    always: "on every payment",
  },
  planInterval: {
    "2week": "{plan}, 2 weeks",
    month: "{plan} monthly",
    "3month": "{plan}, 3 months",
  },
  cap: "At most {cap} off each payment.",
  newCustomers: "For new customers.",
  existingCustomers: "For existing customers.",
  noTrial: "Not with the {price} trial.",
  trialOnly: "{plan} only with the {price} trial.",
  ends: "Ends {date}.",
} as const;
