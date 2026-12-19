import type { Messages } from "..";
import type { Translation } from "../../types";

// The Pricing page, in German.
export default {
  h1: "Kostenlos suchen. Mit Pro bewerben.",
  lede: "Alle Jobs zu lesen ist kostenlos, so lange du willst. Wenn du dich bewerben möchtest, öffnet Pro die Links, passt deinen Lebenslauf an und füllt die Formulare aus.",
  free: "Kostenlos",
  freeGets: {
    jobs: "Jeder offene Job, mit voller Beschreibung",
    pages: "Alle Unternehmen, die Gehälter und die Karte",
    fit: "Die {count} Jobs, die am besten zu deinem Lebenslauf passen",
    resume: {
      one: "{count} gespeicherter Lebenslauf, angepasst an {tailor} Jobs im Monat",
      other: "{count} gespeicherte Lebensläufe, angepasst an {tailor} Jobs im Monat",
    },
    track: "Eine Liste aller Jobs, auf die du dich beworben hast",
    tools: "Alle kostenlosen Tools, ohne Konto",
  },
  browse: "Jobs ansehen",
  per: {
    "2week": "für 2 Wochen",
    month: "im Monat",
    "3month": "für 3 Monate",
  },
  adds: "Alles aus dem kostenlosen Tarif, dazu:",
  proGets: {
    fit: "Jeder Job, der zu deinem Lebenslauf passt, nicht nur {count}",
    links: "Der Bewerbungslink bei jedem Job, direkt zur Original-Anzeige",
    resumes: "{count} Lebensläufe im Monat, jeder an einen Job angepasst",
    letters: "{count} Anschreiben und Formularantworten im Monat",
    forms: "Formulare in Chrome ausgefüllt; du prüfst und schickst ab",
    saved: "Gespeicherte Jobs, damit du sie wiederfindest",
    formats: "Alle {formats} Formate, {resumes} Lebensläufe und Word-Downloads",
  },
  suggested: "Empfohlen",
  save: "{amount} sparen",
  get: "Pro für {period} holen",
  usd: "Preise in US-Dollar.",
  questions: "Fragen",
  faq: {
    cancel: {
      q: "Wie kündige ich?",
      a: "Auf deiner Kontoseite, jederzeit. Du behältst deinen Tarif bis zum Ende des bezahlten Zeitraums und es wird nichts mehr abgebucht.",
    },
    tax: {
      q: "Kommen Steuern dazu?",
      a: "Je nachdem, wo du wohnst, kann beim Bezahlen Mehrwertsteuer dazukommen. Die Preise sind in US-Dollar, deine Bank rechnet sie eventuell in deine Währung um.",
    },
    payments: {
      q: "Wer wickelt die Zahlungen ab?",
      a: "{merchant}, unser Merchant of Record. Der Anbieter wickelt deine Zahlung auf seiner eigenen Bezahlseite ab, schickt dir die Belege und kümmert sich um Umsatz- oder Mehrwertsteuer. Auf deiner Kartenabrechnung erscheint die Zahlung unter seinem Namen, beginnend mit {prefix}. Deine vollständige Kartennummer sehen wir nie.",
    },
    refund: {
      q: "Kann ich eine Erstattung bekommen?",
      a: "Erstattungsanfragen bearbeitet {merchant}, unser Merchant of Record, nach seinen <link>Käuferbedingungen</link>. Du kannst außerdem jederzeit auf deiner Kontoseite kündigen und wirst dann nicht erneut belastet. Siehe auch unsere <link>Erstattungsrichtlinie</link>.",
    },
    change: {
      q: "Kann ich ändern, wie oft ich zahle?",
      a: "Nicht mitten im Zeitraum. Kündige auf deiner Kontoseite, dann behältst du Pro bis zum Ende des bezahlten Zeitraums und wählst danach 2 Wochen, 1 Monat oder 3 Monate.",
    },
    resumes: {
      q: "Was passiert mit meinen Lebensläufen, wenn ich kündige?",
      a: "Nichts. Sie gehören weiter dir, und du kannst sie kostenlos bearbeiten und herunterladen.",
    },
  },
} satisfies Translation<Messages["boardPricing"]>;
