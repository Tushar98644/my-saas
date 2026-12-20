import type { Messages } from "..";
import type { Translation } from "../../types";

// Header, footer, navigation, the language picker and the 404 page, in German.
export default {
  nav: {
    label: "Hauptnavigation",
    jobs: "Jobs",
    companies: "Unternehmen",
    salaries: "Gehälter",
    map: "Karte",
    tools: "Tools",
    pricing: "Preise",
    signIn: "Anmelden",
    dashboard: "Dashboard",
    menu: "Menü",
  },
  checkMyResume: "Lebenslauf hinzufügen",
  // At the end of every tool's page: three more tools, then the way back to all of them.
  moreTools: { title: "Weitere Tools", all: "Alle Tools ansehen" },
  footer: {
    label: "Fußzeile",
    groups: {
      product: "Produkt",
      legal: "Rechtliches",
    },
    links: {
      resumeBuilder: "Lebenslauf erstellen",
      jobMatch: "Job-Abgleich",
      freeTools: "Kostenlose Tools",
      applicationTracker: "Bewerbungstracker",
      pricing: "Preise",
      resumeExamples: "Lebenslauf-Beispiele",
      resumeTemplates: "Lebenslauf-Vorlagen",
      atsGuides: "ATS-Ratgeber",
      comparisons: "Vergleiche",
      blog: "Blog",
      jobLists: "Jobs nach Beruf und Ort",
      startupJobs: "Startup-Jobs",
      hiringReport: "Bericht zu Startup-Stellen",
      students: "Für Studierende",
      privacy: "Datenschutz",
      terms: "Nutzungsbedingungen",
      refunds: "Erstattungen",
      acceptableUse: "Zulässige Nutzung",
    },
    payments: "Zahlungen über {merchant}",
    language: "Sprache",
  },
  languageHint: {
    text: "Diese Seite gibt es auch auf Deutsch.",
    link: "Auf Deutsch lesen",
    dismiss: "Schließen",
  },
  notFound: {
    title: "Seite nicht gefunden",
    otto: "Otto, der Otter, sieht besorgt aus",
    text: "Ich habe überall gesucht, aber diese Seite gibt es hier nicht. Vielleicht ist der Link alt oder falsch geschrieben.",
    home: "Zur Startseite",
  },
} satisfies Translation<Messages["site"]>;
