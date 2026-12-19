import type { Messages } from "..";
import type { Translation } from "../../types";

// The buyer questions llms-full.txt answers for the home page, in German.
export default {
  faq: {
    items: {
      matches: {
        question: "Findet Otto Jobs, die zu meinem Lebenslauf passen?",
        answer:
          "Ja. Jeden Tag liest Otto offene Stellen auf den Karriereseiten von Unternehmen und in öffentlichen Job-Feeds und gleicht sie mit deinem Lebenslauf ab. Sie kommen einzeln als Karten: wische nach rechts, um einen Job zu speichern, nach links, um ihn zu überspringen, und Otto fragt nach dem Grund, damit er lernt, was du nicht willst. Free zeigt dir täglich deine {matches} passendsten Jobs; {pro} zeigt alle.",
      },
      apply: {
        question: "Bewirbt sich Otto für mich?",
        answer:
          "Nein, mit Absicht. Mit {pro} füllt Otto die Bewerbung mit deinem Lebenslauf direkt im Formular der Stelle aus und entwirft Antworten auf ihre Fragen. Du prüfst alles und klickst selbst auf Absenden, also geht nichts raus, was du nicht gelesen hast.",
      },
      free: {
        question: "Ist der Download wirklich kostenlos?",
        answer:
          "Ja. Bearbeiten, Recruiter-Prüfungen und PDF-Downloads sind kostenlos, ohne Bezahlschranke beim letzten Schritt, und Free enthält {fixes} Zeilenkorrekturen und {tailors} angepasste Versionen pro Monat mit Otto. Pro bringt alle Bewerbungslinks, den Rest von Ottos KI-Hilfe, mehr Formate, mehr Lebensläufe und zusätzlich Word-Downloads.",
      },
      ats: {
        question: "Was ist ein ATS?",
        answer:
          "Ein Bewerbermanagementsystem (Applicant Tracking System): die Software, mit der die meisten Arbeitgeber Bewerbungen sammeln und sortieren. Es liest den Text in deiner Datei, und aufwendige Layouts können ihn durcheinanderbringen. Otto zeigt dir genau, was es liest.",
      },
      invent: {
        question: "Erfindet Otto Dinge in meinem Lebenslauf?",
        answer:
          "Nein. Otto fragt dich nach Fakten wie Zahlen und Ergebnissen und nutzt nur, was du ihm sagst. Du prüfst jede Änderung, bevor sie in deinen Lebenslauf kommt.",
      },
      talk: {
        question: "Kann ich sprechen statt tippen?",
        answer:
          "Ja. Die Felder, in die du für Otto schreibst, haben ein Mikrofon, auch bei Ottos Fragen, wenn er eine Zeile verbessert. Drück darauf und sprich, und drück noch einmal, wenn du fertig bist. Das funktioniert in jedem modernen Browser. In manchen Browsern wie Brave und Firefox musst du angemeldet sein. Otto behält nur den Text.",
      },
      account: {
        question: "Brauche ich ein Konto?",
        answer:
          "Nicht zum Prüfen, Bearbeiten oder Herunterladen. Backups, Ottos {fixes} Zeilenkorrekturen und {tailors} angepasste Versionen pro Monat brauchen ein kostenloses Konto: Melde dich mit Google oder einem 6-stelligen Code per E-Mail an, ohne Passwort. Der Rest von Ottos KI-Hilfe und die volle Liste passender Jobs (Free zeigt deine {matches} besten) gibt es mit {pro}. {trialHeadline}: {trialSentence}",
      },
      data: {
        question: "Wo werden meine Daten gespeichert?",
        answer:
          "Deine Lebensläufe werden in deinem Browser gespeichert. Wenn du dich anmeldest, speichern wir zusätzlich ein Backup, damit du sie auf jedem Gerät öffnen kannst. Hochgeladene Dateien lesen wir, um den Text zu bekommen, und verwerfen sie dann. Details stehen in unserer <link>Datenschutzerklärung</link>.",
      },
      cancel: {
        question: "Kann ich jederzeit kündigen?",
        answer:
          "Ja. Kündige deinen Tarif auf deiner Kontoseite, wann immer du willst. Du behältst ihn bis zum Ende des bezahlten Zeitraums und zahlst danach nichts mehr.",
      },
      anyJob: {
        question: "Funktioniert es für jeden Job?",
        answer:
          "Ja, vom ersten Job bis zu Senior-Rollen, in jedem Bereich. Das Anpassen funktioniert mit jeder Stellenanzeige, die du einfügst. Otto liest Lebensläufe auf Englisch am besten. Die <link>Lebenslauf-Beispiele</link> zeigen {count} Jobs, von Berufseinsteigern bis zum Vertrieb.",
      },
    },
  },
} satisfies Translation<Messages["home"]>;
