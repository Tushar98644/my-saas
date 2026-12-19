import type { Messages } from "..";
import type { Translation } from "../../types";

// The Chrome extension's page, in German.
export default {
  h1: "Bewirb dich auf der Seite des Unternehmens. Otto füllt das Formular aus.",
  lede: "Otto für Chrome vergleicht jede Stelle mit deinem Lebenslauf, direkt dort, wo du sie liest. Mit Pro füllt Otto die Bewerbung aus und hängt deinen Lebenslauf an. Du prüfst jede Antwort und schickst selbst ab.",
  add: "Zu Chrome hinzufügen, kostenlos",
  seeHow: "So funktioniert es",
  needs: "Du brauchst ein kostenloses Otto-Sensei-Konto. In 9 Sprachen.",
  again: "Noch einmal",
  how: "So läuft die Bewerbung",
  steps: {
    open: {
      title: "Öffne eine Stellenanzeige",
      text: "Auf einer Jobseite oder der Karriereseite eines Unternehmens. Ottos Abzeichen zeigt, wie gut es passt, ohne Klick.",
    },
    fill: {
      title: "Klick auf „Mit Otto ausfüllen“",
      text: "Otto füllt das Formular mit deinem Lebenslauf und deinen gespeicherten Antworten aus und hängt die Version an, die du für diesen Job angepasst hast.",
    },
    check: {
      title: "Prüfen und absenden",
      text: "Jede Antwort bleibt änderbar. Otto schickt nie eine Bewerbung für dich ab.",
    },
  },
  does: "Was die Erweiterung kann",
  free: "Kostenlos",
  pro: "Pro",
  features: {
    match: {
      title: "Deine Passung bei jeder Stelle",
      text: "Wie viele der gesuchten Fähigkeiten dein Lebenslauf zeigt, etwa „7 von 9 Fähigkeiten“, und welche fehlen.",
    },
    rights: {
      title: "Ob du dort arbeiten darfst",
      text: "Eine klare Zeile zur Arbeitserlaubnis, etwa „US-Arbeitserlaubnis nötig“, bevor du Zeit hineinsteckst.",
    },
    save: {
      title: "Job speichern",
      text: "Ein Klick legt ihn mit einer Kopie der Anzeige auf dein Otto-Board, denn Anzeigen verschwinden.",
    },
    fill: {
      title: "Mit Otto ausfüllen",
      text: "Füllt Bewerbungsformulare mit deinem Lebenslauf und deinen gespeicherten Antworten aus und hängt deinen Lebenslauf an.",
    },
    draft: {
      title: "Mit Otto entwerfen",
      text: "Schreibt aus deinem Lebenslauf eine erste Antwort auf jede offene Frage. Du bearbeitest sie vor dem Absenden.",
    },
    private: {
      title: "Von Anfang an privat",
      text: "Der Vergleich läuft auf deinem Computer. Beim Prüfen einer Stelle wird nichts verschickt; nur Speichern und Ausfüllen greifen auf dein Konto zu.",
    },
  },
  end: {
    title: "Den Job hier finden. Dort schneller bewerben.",
    text: "Sieh dir alle offenen Jobs bei Otto an und lass die Erweiterung das Formular auf der Seite des Unternehmens übernehmen.",
  },
  browse: "Jobs ansehen",
} satisfies Translation<Messages["boardExtension"]>;
