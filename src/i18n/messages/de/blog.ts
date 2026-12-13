import type { Messages } from "..";
import type { Translation } from "../../types";

// The blog's words around the articles, in German. They publish nothing until articles are translated
// (docs/blog-translation.md).
export default {
  crumb: "Blog",
  meta: {
    title: "Ratgeber Jobsuche: Lebenslauf, Vorstellungsgespräch, Vorlagen",
    description:
      "Praktische Ratgeber zu Lebenslauf, Bewerbung und Vorstellungsgespräch vom {brand}-Team. Jeder beginnt mit einer Vorlage, Checkliste oder einem Tool.",
  },
  index: {
    eyebrow: "Blog",
    title: "Ratgeber für die Jobsuche",
    titleEm: "mit etwas, das du heute nutzen kannst.",
    intro:
      "Klare, praktische Ratgeber zu Lebenslauf, Bewerbung und Vorstellungsgespräch. Jeder beginnt mit einer Vorlage, einer Checkliste oder einem Tool, das du sofort nutzen kannst.",
    latest: "Neu",
    read: "Ratgeber lesen",
    allTitle: "Alle Artikel",
    moreTitle: "Weitere Ratgeber",
    feed: "RSS-Feed",
  },
  article: {
    byline: "Vom {brand}-Team",
    updated: "Aktualisiert am {date}",
    readTime: "{minutes} Min. Lesezeit",
    contents: "Auf dieser Seite",
    top: "Vorlage",
    checklist: "Checkliste",
    copy: "Vorlage kopieren",
    copied: "Kopiert",
    copyWhat: "Vorlage",
    copyFailed: "Kopieren fehlgeschlagen",
    copyFailedHint: "Markiere den Text im Kasten und kopiere ihn von dort.",
    example: "Beispiel",
    why: "Warum es funktioniert",
    toolsTitle: "Probier es mit Otto",
    faqTitle: "Häufige Fragen",
    relatedTitle: "Weiterlesen",
  },
  tools: {
    resumeChecker: {
      title: "Lebenslauf-Check",
      text: "Lade deinen Lebenslauf als PDF oder Word hoch und sieh, welchen Text Bewerbersoftware daraus liest und welche Dateiprüfungen er besteht. Ohne Konto.",
    },
    jobMatch: {
      title: "Abgleich mit der Stelle",
      text: "Füge deinen Lebenslauf und eine Stellenanzeige ein und sieh, welche Fähigkeiten die Anzeige nennt und welche dein Lebenslauf zeigt.",
    },
    bulletChecker: {
      title: "Check für Lebenslauf-Zeilen",
      text: "Füge die Zeilen deines Lebenslaufs ein und sieh, welche schwach beginnen, kein Ergebnis nennen oder auf Floskeln setzen.",
    },
    aiResumeCheck: {
      title: "Klingt dein Lebenslauf nach KI?",
      text: "Füge deinen Lebenslauf ein und sieh, welche Zeilen nach generischem KI-Text klingen und wie sie nach dir klingen.",
    },
    scamCheck: {
      title: "Check für Fake-Jobs",
      text: "Füge eine Stellenanzeige oder Nachricht ein und sieh die Warnzeichen eines Fake-Jobs, bevor du antwortest.",
    },
  },
  freeTools: {
    title: "Aus dem Blog",
    text: "Praktische Ratgeber vom {brand}-Team, jeder mit einer Vorlage oder Checkliste zum Kopieren.",
    all: "Alle Artikel",
  },
} satisfies Translation<Messages["blog"]>;
