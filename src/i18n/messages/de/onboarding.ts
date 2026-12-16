import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  tip: {
    position: "{position} von {total}",
    skip: "Tipps überspringen",
    back: "Zurück",
    next: "Weiter",
    done: "Verstanden",
  },
  studio: {
    "read-text": {
      title: "Was das Bewerbermanagementsystem liest",
      body: "So liest ein Bewerbermanagementsystem deine Datei. Was hier fehlt, fehlt auch Recruitern.",
    },
    "fix-with-otto": {
      title: "Korrigiere eine Zeile mit Otto",
      body: "Markierungen zeigen Zeilen, die Arbeit brauchen. Ich frage nach Fakten und schreibe neu. Zahlen erfinde ich nie.",
    },
    tailor: {
      title: "An einen Job anpassen",
      body: "Füg einen Link zur Anzeige ein. Ich zeige, was sie verlangt, und helfe dir zu ergänzen, was du wirklich hast.",
    },
    download: {
      title: "Kostenlos herunterladen",
      body: "Dein PDF ist kostenlos, immer. Danach prüfe ich es noch einmal und zeige, was sich geändert hat.",
    },
  },
  dashboard: {
    setup: {
      title: "Als Nächstes",
      none: "Was als Nächstes ansteht, das Wichtigste zuerst. Jede Zeile verschwindet, sobald sie erledigt ist.",
      steps: {
        one: "Lebenslauf, Rolle und Ort, die Erweiterung, dann deine Treffer. Dein {count} Schritt hakt sich selbst ab.",
        other:
          "Lebenslauf, Rolle und Ort, die Erweiterung, dann deine Treffer. Deine {count} Schritte haken sich selbst ab.",
      },
    },
    matches: {
      title: "Deine neuen Treffer",
      body: "Stellen, die zu deinem Lebenslauf passen, die besten zuerst. Otto sucht jeden Tag neue.",
    },
    extension: {
      title: "Die Chrome-Erweiterung",
      body: "Sie zeigt dein Match bei jeder Stellenanzeige. Dann füllt Mit Otto ausfüllen die Bewerbung aus.",
    },
    jobs: {
      title: "Jobs für dich",
      body: "Offene Stellen von Karriereseiten, sortiert danach, wie gut jede zu deinem Lebenslauf passt.",
    },
    applications: {
      title: "Bewerbungen",
      body: "Dein Board füllt sich von selbst aus Jobs und der Erweiterung. Schieb jede Stelle weiter, sobald du etwas hörst.",
    },
    ask: {
      title: "Frag Otto",
      body: "Dein persönlicher Assistent. Frag Otto alles zu Jobs, deinem Lebenslauf oder deinen Bewerbungen.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
