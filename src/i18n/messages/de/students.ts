import type { Messages } from "..";
import type { Translation } from "../../types";

// Die Seite für Studierende und Absolventen (/students), auf Deutsch.
export default {
  meta: {
    title: "Kostenlose Jobsuche-Tools für Studierende und Absolventen",
    description:
      "Kostenlose Tools für Studierende und Absolventen: ATS-Check des Lebenslaufs ohne Anmeldung, {matches} passende Jobs am Tag und {tailor} angepasste Versionen im Monat.",
  },
  crumb: "Studierende",
  eyebrow: "Für Studierende und Absolventen",
  title: "Kostenlose Tools für die Jobsuche, für Studierende",
  titleEm: "und Absolventen",
  intro:
    "Sieh, wie Bewerbungssoftware deinen Lebenslauf liest, finde Jobs, die zu ihm passen, pass ihn an eine Stellenanzeige an und behalte im Blick, was du verschickst. Kostenlos zum Start, ohne Karte und ohne Zeitlimit.",
  action: "Meinen Lebenslauf hochladen",
  actionNote:
    "Der Lebenslauf-Check braucht kein Konto. Für den Rest brauchst du ein kostenloses Konto.",
  toolsTitle: "Was du kostenlos bekommst",
  noAccount: "Ohne Konto",
  freeAccount: "Kostenloses Konto",
  tools: {
    checker: {
      title: "ATS-Check für den Lebenslauf",
      text: "Lade deinen Lebenslauf als PDF oder Word hoch und sieh, welchen Text Bewerbungssoftware daraus liest und welche Dateiprüfungen bestanden sind.",
    },
    jobs: {
      title: "Jobs, die zu deinem Lebenslauf passen",
      text: "Deine {matches} passendsten Jobs jeden Tag, eine Karte nach der anderen. Wisch nach rechts, um einen Job zu behalten, nach links, um ihn auszulassen, und Otto lernt, was er überspringen soll.",
    },
    tailor: {
      title: "Dein Lebenslauf, angepasst an eine Stelle",
      text: "Otto verbessert schwache Zeilen und passt deinen Lebenslauf an eine Stellenanzeige an, nur mit Fakten, die du ihm gibst: {tailor} angepasste Versionen und {fix} Zeilenkorrekturen im Monat.",
    },
    tracker: {
      title: "Bewerbungstracker",
      text: "Alle Bewerbungen auf einem Board, mit dem Lebenslauf, den du geschickt hast, Erinnerungen zum Nachfassen und Terminen für Vorstellungsgespräche.",
    },
    templates: {
      title: "Lebenslauf-Vorlagen",
      text: "{freeFormats} gibt es kostenlos als PDF: eine Spalte echter Text, den Bewerbungssoftware lesen kann.",
    },
    example: {
      title: "Lebenslauf-Beispiel für Berufseinsteiger",
      text: "Ein vollständiger einseitiger Lebenslauf für den ersten Job, aufgebaut auf Projekten und einem Praktikum, mit den Fehlern, die du vermeiden solltest.",
    },
  },
  centres: {
    title: "Für Career Services an Hochschulen",
    intro:
      "Sie können diese Seite gern auf Ihrer Seite mit Karriere-Tools verlinken oder {brand} Ihren Studierenden empfehlen. Für Studierende ist der Start kostenlos, ohne Karte und ohne Zeitlimit.",
    blurbTitle: "Eine kurze Beschreibung zum Kopieren",
    blurbHint: "Übernehmen Sie sie so auf Ihre Tool-Seite oder passen Sie sie an.",
    blurb:
      "{brand} ({url}) bietet kostenlose Tools für die Jobsuche für Studierende und Absolventen. Prüfe ohne Konto, wie Bewerbungssoftware deinen Lebenslauf liest, und melde dich dann kostenlos an, um jeden Tag Jobs zu sehen, die zu deinem Lebenslauf passen, ihn an eine Stelle anzupassen und deine Bewerbungen im Blick zu behalten.",
    contact:
      "Fragen, oder etwas, das Ihre Studierenden brauchen? Schreiben Sie an <link>{email}</link>.",
  },
  faqTitle: "Fragen von Studierenden",
  faq: {
    free: {
      question: "Ist es für Studierende wirklich kostenlos?",
      answer:
        "Ja. Der Free-Plan kostet nichts, braucht keine Karte und hat kein Zeitlimit. Er enthält den Lebenslauf-Check, {matches} passende Jobs am Tag, {tailor} angepasste Versionen und {fix} Zeilenkorrekturen im Monat, {resumes} Lebenslauf und den Bewerbungstracker. {pro} bringt alle passenden Jobs und mehr Hilfe von Otto, nur wenn du willst.",
    },
    account: {
      question: "Brauche ich ein Konto?",
      answer:
        "Für den Lebenslauf-Check nicht: Lade deine Datei hoch und sieh, was Bewerbungssoftware liest, ohne Konto und ohne E-Mail. Passende Jobs, angepasste Versionen und der Tracker brauchen ein kostenloses Konto, damit Otto deinen Lebenslauf und deine Bewerbungen speichern kann.",
    },
    internships: {
      question: "Klappt das auch für Praktika und den ersten Job?",
      answer:
        "Ja. Otto liest das Level jeder Stelle, Praktika eingeschlossen. Wähle unter Level auf deiner Karte Was du suchst Praktikum oder Einstieg, um diese Jobs zu sehen. Das <link>Lebenslauf-Beispiel für Berufseinsteiger</link> zeigt einen Lebenslauf, der auf Projekten und einem Praktikum aufbaut.",
    },
    data: {
      question: "Was passiert mit meinem Lebenslauf und meinen Daten?",
      answer:
        "Der Lebenslauf-Check liest deine Datei und verwirft sie dann. Mit einem Konto werden dein Lebenslauf und deine Bewerbungen gespeichert, damit du sie bearbeiten und verfolgen kannst, und du kannst dein Konto mit allem, was darin gespeichert ist, jederzeit löschen. Die <link>Datenschutzerklärung</link> hat die Details.",
    },
  },
  closing: {
    title: "Fang mit deinem Lebenslauf an.",
    otto: "Otto liest einen Lebenslauf",
    note: "Kostenlos, ohne Karte. Der Lebenslauf-Check klappt ohne Konto.",
  },
} satisfies Translation<Messages["students"]>;
