import type { Messages } from "..";
import type { Translation } from "../../types";

// The salary to hourly calculator page in German.
export default {
  meta: {
    title: "Gehalt in Stundenlohn umrechnen, kostenlos",
    description:
      "Rechne ein Jahresgehalt in Stunden-, Tages-, Wochen- oder Monatslohn um, oder einen Stundenlohn in ein Gehalt. Mit deinen Stunden. Kostenlos, ohne Konto.",
  },
  toolName: "Gehaltsrechner von {brand}",
  eyebrow: "Kostenlos, ohne Anmeldung",
  title: "Rechne dein Gehalt um",
  titleEm: "in einen Stundenlohn.",
  intro:
    "Gib deinen Lohn für einen Zeitraum ein und sieh ihn pro Stunde, Tag, Woche, zwei Wochen, Monat und Jahr. Mit deinen eigenen Stunden und Wochen, direkt in deinem Browser.",
  tool: {
    amount: "Dein Lohn",
    amountPlaceholder: "52.000",
    period: "Bezahlt pro",
    currency: "Währung",
    hours: "Stunden pro Woche",
    days: "Tage pro Woche",
    weeks: "Bezahlte Wochen im Jahr",
    weeksHint:
      "52, wenn dein Urlaub bezahlt ist. Zieh die Wochen ab, für die du nicht bezahlt wirst.",
    periods: {
      hour: "Stunde",
      day: "Tag",
      week: "Woche",
      biweek: "Zwei Wochen",
      month: "Monat",
      year: "Jahr",
    },
    result: {
      title: "Dein Lohn, brutto",
      rows: {
        hour: "Pro Stunde",
        day: "Pro Tag",
        week: "Pro Woche",
        biweek: "Alle zwei Wochen",
        month: "Pro Monat",
        year: "Pro Jahr",
      },
      note: "Brutto, vor Steuern und Abgaben, bei {hours} Stunden pro Woche und {weeks} Wochen. Überstunden und Boni sind nicht eingerechnet.",
    },
    empty: "Gib deinen Lohn ein, um ihn für jeden Zeitraum zu sehen.",
    invalid: "Nutze 1 bis 100 Stunden pro Woche, 1 bis 7 Tage und 1 bis 52 Wochen.",
  },
  faqTitle: "So funktioniert der Rechner",
  faq: {
    formula: {
      question: "Wie rechne ich ein Gehalt in einen Stundenlohn um?",
      answer:
        "Teile das Jahresgehalt durch deine Arbeitsstunden im Jahr. Bei 40 Stunden pro Woche und 52 Wochen sind das 2.080 Stunden, also sind 52.000 € im Jahr 25 € pro Stunde.",
    },
    quick: {
      question: "Gibt es eine schnelle Faustregel?",
      answer:
        "Halbiere das Jahresgehalt und streiche drei Nullen: 60.000 € im Jahr sind etwa 30 € pro Stunde. Umgekehrt verdoppelst du den Stundenlohn und hängst drei Nullen an. Das setzt etwa 2.000 Stunden im Jahr voraus.",
    },
    weeks: {
      question: "Was trage ich bei bezahlten Wochen ein?",
      answer:
        "52, wenn Urlaub und Feiertage bezahlt sind, wie bei den meisten Gehältern. Wirst du pro Stunde bezahlt und nimmst zwei Wochen unbezahlt frei, nimm 50.",
    },
    monthly: {
      question: "Warum ist der Monatslohn nicht viermal der Wochenlohn?",
      answer:
        "Ein Monat ist etwas länger als vier Wochen. Ein Jahr hat 52 Wochen und 12 Monate, also steckt in einem Monat der Lohn von etwa 4,33 Wochen.",
    },
    tax: {
      question: "Zieht der Rechner Steuern ab?",
      answer:
        "Nein. Alle Zahlen sind brutto, vor Steuern, Sozialabgaben und anderen Abzügen, weil diese davon abhängen, wo du lebst und wie du bezahlt wirst.",
    },
    stored: {
      question: "Wird mein Lohn gespeichert?",
      answer:
        "Nein. Die Rechnung läuft in deinem Browser, und nichts, was du eingibst, verlässt ihn. Du brauchst kein Konto.",
    },
  },
  common: {
    title: "Häufige Beträge",
    hourly: "Stundenlohn in Jahresgehalt",
    yearly: "Jahresgehalt in Stundenlohn",
    monthly: "Vom Monatsgehalt zum Stundenlohn",
  },
  amount: {
    titleHour: "{amount} Stundenlohn: wie viel im Monat?",
    titleYear: "{amount} Jahresgehalt: wie viel im Monat?",
    titleMonth: "{amount} brutto im Monat: wie viel pro Stunde?",
    descriptionHour:
      "{amount} pro Stunde sind {month} im Monat und {answer} im Jahr bei 40 Stunden pro Woche. Sieh den Betrag pro Tag und Woche und in Teilzeit, brutto.",
    descriptionYear:
      "{amount} im Jahr sind {month} im Monat und {answer} pro Stunde bei 40 Stunden pro Woche. Sieh den Betrag pro Tag und Woche und in Teilzeit, brutto.",
    descriptionMonth:
      "{amount} brutto im Monat sind {answer} pro Stunde oder {year} im Jahr bei 40 Stunden pro Woche. Sieh den Betrag pro Tag und Woche und in Teilzeit.",
    labelHour: "{amount} pro Stunde",
    labelYear: "{amount} im Jahr",
    labelMonth: "{amount} brutto im Monat",
    answerHour: "{amount} pro Stunde sind {month} im Monat oder {answer} im Jahr.",
    answerYear: "{amount} im Jahr sind {month} im Monat oder {answer} pro Stunde.",
    answerMonth: "{amount} brutto im Monat sind {answer} pro Stunde oder {year} im Jahr.",
    basis: "Brutto, bei 40 Stunden pro Woche und 52 Wochen: 2.080 Stunden im Jahr.",
    periodsTitle: "Jeder Zeitraum",
    hoursTitle: "Bei anderen Wochenstunden",
    hoursHead: "Stunden pro Woche",
    hoursHour: "Im Jahr",
    hoursMonth: "Im Monat",
    hoursYear: "Pro Stunde",
    calcTitle: "Rechne mit deinen eigenen Stunden und Wochen",
    nearbyTitle: "Beträge in der Nähe",
    back: "Alle Beträge im Gehaltsrechner",
    faq: {
      tax: {
        question: "Ist das brutto oder netto?",
        answer:
          "Brutto. Steuern, Sozialabgaben und Altersvorsorge gehen noch ab, und wie viel, hängt davon ab, wo du lebst und wie du bezahlt wirst.",
      },
      partTime: {
        questionHour: "Wie viel sind {amount} pro Stunde in Teilzeit?",
        questionYear: "Wie viel pro Stunde sind {amount} im Jahr in Teilzeit?",
        questionMonth: "Wie viel pro Stunde sind {amount} brutto im Monat in Teilzeit?",
        answer:
          "Bei {hours} Stunden pro Woche und 52 Wochen sind es {answer}. Die Tabelle oben zeigt andere Stunden.",
      },
      month: {
        question: "Wie viel ist das im Monat?",
        answer:
          "{answer} im Monat, brutto. Ein Jahr hat 12 Monate und 52 Wochen, also steckt in einem Monat der Lohn von etwa 4,33 Wochen.",
      },
    },
  },
  closing: {
    otto: "Otto, der Otter, liest einen Lebenslauf",
    title: "Mehr Stundenlohn im Blick? Finde Jobs, die zu deinem Lebenslauf passen.",
    cta: "Jobs ansehen, die zu deinem Lebenslauf passen",
    note: "Otto findet jeden Tag Jobs, die zu deinem Lebenslauf passen.",
  },
} satisfies Translation<Messages["salaryCalculator"]>;
