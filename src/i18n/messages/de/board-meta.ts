import type { Messages } from "..";
import type { Translation } from "../../types";

// What search engines show for the board's pages, in German.
export default {
  jobs: {
    title: "Finde Jobs, die zu deinem Lebenslauf passen",
    description:
      "Such offene Jobs nach Titel, Ort und Gehalt und sieh, welche zu deinem Lebenslauf passen. Otto passt ihn an und füllt die Bewerbung aus. Kostenlos starten.",
  },
  companies: {
    title: "Unternehmen, die einstellen, und was sie zahlen",
    description:
      "Sieh, welche Unternehmen einstellen, für welche Arbeit, wo und was sie zahlen. Öffne ein Unternehmen, um alle seine offenen Jobs zu sehen.",
  },
  company: {
    title: "Jobs des Unternehmens",
  },
  map: {
    title: "Job-Karte: offene Jobs nach Stadt",
    description:
      "Dreh den Globus und sieh, wie viele Jobs in jeder Stadt offen sind, wer dort einstellt und was üblicherweise gezahlt wird. Filtere nach Beruf oder remote.",
  },
  city: {
    title: "Jobs in {city}: wer gerade einstellt",
    description:
      "Offene Jobs in {city}: die Unternehmen, die einstellen, was sie zahlen und die neuesten Stellen zuerst. Filtere nach Bereich, Stufe oder remote.",
  },
  salaries: {
    title: "Gehälter: was offene Jobs heute zahlen",
    description:
      "Sieh nach, was ein Job je nach Titel und Ort zahlt, anhand der Gehälter, die Unternehmen in offenen Stellen angeben. Mit Median und jeder Stufe.",
  },
  pricing: {
    title: "Preise: kostenlos suchen, mit Pro bewerben",
    description:
      "Lies alle Jobs kostenlos. Pro öffnet die Bewerbungslinks, passt deinen Lebenslauf an jeden Job an und füllt die Formulare aus. Zwei Wochen, ein Monat oder drei.",
  },
  extension: {
    title: "Chrome-Erweiterung, die Bewerbungen ausfüllt",
    description:
      "Otto für Chrome füllt Bewerbungsformulare mit deinem Lebenslauf aus, auf der Seite des Unternehmens. Du prüfst jede Antwort und schickst sie ab.",
  },
} satisfies Translation<Messages["boardMeta"]>;
