import type { Messages } from "..";
import type { Translation } from "../../types";

// The board's nav and the Get Pro sheet, in German.
export default {
  close: "Schließen",
  nav: {
    main: "Hauptnavigation",
    jobs: "Jobs",
    myJobs: "Meine Jobs",
    resumes: "Lebensläufe",
    companies: "Unternehmen",
    salaries: "Gehälter",
    map: "Karte",
    tools: "Tools",
    pricing: "Preise",
    signIn: "Anmelden",
    addResume: "Lebenslauf hinzufügen",
    saved: "Gespeichert",
    savedJobs: "Gespeicherte Jobs",
    getPro: "Pro holen",
    menu: "Menü",
    closeMenu: "Menü schließen",
    account: "Konto, {email}",
    accountBilling: "Konto und Abrechnung",
    deleted: "Zuletzt gelöscht",
    feedback: "Feedback senden",
    signOut: "Abmelden",
    pro: "Pro",
    free: "Kostenloser Tarif",
  },
  pro: {
    title: "Pro holen",
    already: "Du hast Pro schon. Hier steht dir alles offen.",
    why: "Pro findet jeden Job, der zu deinem Lebenslauf passt, und hilft dir beim Bewerben.",
    get1: "Jeder Job, der zu deinem Lebenslauf passt, nicht nur {count} am Tag",
    get2: "{resumes} angepasste Lebensläufe und {letters} Anschreiben im Monat",
    get3: "Bewerbungsformulare in Chrome mit deinem Lebenslauf ausgefüllt; du prüfst und schickst ab",
    get4: "Der Bewerbungslink bei jedem Job",
    get5: "Gespeicherte Jobs, damit du sie wiederfindest",
    howLong: "Wie lange brauchst du es?",
    period: {
      "2week": "2 Wochen",
      month: "1 Monat",
      "3month": "3 Monate",
    },
    renews: {
      "2week":
        "Verlängert sich alle 2 Wochen, bis du kündigst. Das geht jederzeit in deinem Konto. Es können Steuern anfallen.",
      month:
        "Verlängert sich jeden Monat, bis du kündigst. Das geht jederzeit in deinem Konto. Es können Steuern anfallen.",
      "3month":
        "Verlängert sich alle 3 Monate, bis du kündigst. Das geht jederzeit in deinem Konto. Es können Steuern anfallen.",
    },
    perWeek: "Etwa {price} pro Woche",
    closed: "Pro kann gerade nicht gekauft werden. Versuch es später erneut.",
    signIn: "Anmelden und Pro holen",
    opening: "Bezahlseite wird geöffnet…",
    per: {
      "2week": "für 2 Wochen",
      month: "im Monat",
      "3month": "für 3 Monate",
    },
    adds: "Alles aus dem kostenlosen Tarif, dazu:",
    suggested: "Empfohlen",
    save: "{amount} sparen",
    get: "Pro für {period} holen",
    comeBack: "Nach dem Anmelden kommst du auf diese Seite zurück.",
  },
} satisfies Translation<Messages["boardFrame"]>;
