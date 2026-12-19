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
} satisfies Translation<Messages["onboarding"]>;
