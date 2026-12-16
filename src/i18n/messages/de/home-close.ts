import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Lebenslauf hinzufügen",
    continueWith: "Weiter mit {title}",
  },
  pricing: {
    eyebrow: "Preise",
    title: "Starte kostenlos.",
    dim: "Zahle erst, wenn die Jobsuche Fahrt aufnimmt.",
    lead: "<b>{free} umfasst den Lebenslauf-Check und deine {matches} passendsten Jobs.</b> {pro} bringt jeden passenden Job, Mit Otto ausfüllen und Mit Otto entwerfen in Chrome sowie mehr Anpassungen.",
    trialLead: "Teste {pro} {days} Tage lang für {price}.",
    compare: "Alle Pläne vergleichen",
    audience: {
      free: "Für einen ersten Blick.",
      pro: "Für eine aktive Jobsuche.",
      max: "Für eine intensive Jobsuche.",
    },
    noCard: "Keine Karte nötig",
    perMonth: "/ Monat",
    perMonthSpoken: "pro Monat",
    perYear: "/ Jahr",
    perYearSpoken: "pro Jahr",
    yearly: "oder {price} im Jahr",
    trialTag: "{price} für {days} Tage",
    tryFor: "{plan} für {price} testen",
    choose: "{plan} wählen",
    eachMonth: "Jeden Monat",
    features: {
      check: "<b>Lebenslauf-Check</b>, so wie Bewerbersoftware ihn liest",
      fixes: { one: "<b>{count}</b> Zeilenkorrektur", other: "<b>{count}</b> Zeilenkorrekturen" },
      matches: "Deine <b>{count} passendsten</b> Jobs",
      freeFiles: "{resumes}, {templates}, als PDF",
      tailored: {
        one: "<b>{count}</b> angepasster Lebenslauf",
        other: "<b>{count}</b> angepasste Lebensläufe",
      },
      fill: "<b>Mit Otto ausfüllen</b> und <b>Mit Otto entwerfen</b> in Bewerbungsformularen",
      everyMatch: "<b>Jeder</b> passende Job, mit Filtern",
      proFiles: "{resumes} und Word-Dateien",
      everything: "Alles aus {plan}, und mehr:",
      resumes: { one: "{count} Lebenslauf", other: "{count} Lebensläufe" },
      templates: { one: "{count} Vorlage", other: "{count} Vorlagen" },
      tracked: { one: "{count} verfolgter Job", other: "{count} verfolgte Jobs" },
    },
    notes: {
      dollars: "Preise in US-Dollar",
      trial: {
        one: "Der Test für {price} enthält {count} angepassten Lebenslauf",
        other: "Der Test für {price} enthält {count} angepasste Lebensläufe",
      },
      cancel: "Jederzeit kündbar",
    },
  },
  closing: {
    otterAlt: "Otto, der Otter",
    title: "Lass Otto deinen nächsten Job finden.",
    lead: "Lade deinen Lebenslauf einmal hoch und installiere dann die Erweiterung. <b>Keine Karte nötig.</b>",
    add: "Lebenslauf hinzufügen",
    extension: "Chrome-Erweiterung holen",
  },
  footer: {
    tagline: "Deine ganze Jobsuche an einem Ort. Otto entwirft. Du entscheidest.",
    groups: {
      explore: "Entdecken",
      company: "Unternehmen",
    },
    links: {
      resumeCheck: "Lebenslauf-Check",
      jobs: "Jobs und Karte",
      chrome: "Otto für Chrome",
      resumeChecker: "Lebenslauf-Checker",
      connector: "Otto Jobs Connector",
      contact: "Kontakt",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
