import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const NEVADA_NOTICE =
  "https://workday.nevada.edu/resume-parsing-on-the-career-site-is-not-functional/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

const article: BlogArticle = {
  slug: "workday-resume-autofill-not-working",
  title: "Workday füllt den Lebenslauf falsch aus? 7 Lösungen",
  crumb: "Workday-Autofill reparieren",
  description:
    "Workday hat deine Kenntnisse ausgelassen oder Jobs zerlegt? Sieben Lösungen nach Workdays eigener Dokumentation, plus Checkliste vor dem Klick auf Weiter.",
  topic: "Bewerbung",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Du hast deinen Lebenslauf hochgeladen, und Workday hat das halbe Formular falsch ausgefüllt: Jobs zusammengelegt, Daten fehlen, Kenntnisse leer. Manches davon ist so gewollt, das meiste andere liegt am Layout der Datei. Hier sind sieben Lösungen, angefangen mit dem, was Workdays eigene Dokumentation sagt.",
  top: {
    kind: "checklist",
    title: "Prüf das, bevor du bei Workday hochlädst",
    intro: "Ein Punkt pro Lösung unten. Den meisten Bewerbern reichen die ersten fünf.",
    items: [
      "Plane ein, Kenntnisse (Skills) und Sprachen von Hand einzutippen. Workdays Lebenslauf-Leser füllt sie nie aus.",
      "Nutze einen einspaltigen Lebenslauf ohne Bilder, Tabellen oder Textfelder.",
      "Gib jedem Job eine klare Zeile: Titel, Arbeitgeber und Zeitraum wie „03/2023 bis heute“.",
      "Lade ein PDF hoch, dessen Text du markieren kannst, oder eine DOCX-Datei.",
      "Prüf jede ausgefüllte Seite, bevor du auf Weiter klickst: Aufteilung der Jobs, Daten, Abschluss und Hochschule.",
      "Halte einen Textblock mit deinen Jobs und Antworten zum Kopieren bereit, für die Teile, die du neu eintippst.",
      "Wenn das Autofill deines Browsers oder Passwortmanagers mit dem Formular kämpft, schalte es für diese Seite aus.",
    ],
  },
  sections: [
    {
      id: "two-problems",
      title: "Zuerst: Welches Autofill versagt?",
      blocks: [
        {
          type: "p",
          text: "„Autofill“ meint bei einer Workday-Bewerbung zwei verschiedene Dinge, und die Lösungen unterscheiden sich:",
        },
        {
          type: "ul",
          items: [
            "**Workdays eigener Lebenslauf-Leser.** Viele Karriereseiten beginnen mit einer Option wie „Autofill with Resume“ (auf deutschen Seiten etwa „Mit Lebenslauf ausfüllen“). Workday liest deine Datei und füllt My Experience aus: Jobs, Ausbildung und so weiter. Probleme hier kommen von der Datei.",
            "**Dein Browser, Passwortmanager oder eine Erweiterung.** Sie füllen Felder, indem sie raten, was jedes Feld will. Probleme hier kommen vom Raten: deine Telefonnummer im Feld für die Durchwahl, deine Straße im Feld für den Ort.",
          ],
        },
        {
          type: "p",
          text: "Die Lösungen 1 bis 5 betreffen Workdays Leser. Die Lösungen 6 und 7 helfen dir, schneller durchs Formular zu kommen, wenn der Leser nicht hilft.",
        },
      ],
    },
    {
      id: "fix-1-skills",
      title: "Lösung 1: Tipp Kenntnisse und Sprachen selbst ein",
      blocks: [
        {
          type: "p",
          text: `Das hier ist kein Fehler. Workdays Admin-Handbuch sagt, dass der Lebenslauf-Leser die Felder Skills und Languages gar nicht ausfüllt ([Workday-Dokumentation](${WORKDAY_PARSING})). Wenn sie nach dem Hochladen leer sind, funktioniert alles wie vorgesehen.`,
        },
        {
          type: "p",
          text: "Tipp die Kenntnisse aus deinem Lebenslauf ein, die auch die Stellenanzeige nennt, in der Schreibweise der Anzeige. Das Feld schlägt beim Tippen meist Treffer vor; nimm den, der am besten passt.",
        },
      ],
    },
    {
      id: "fix-2-layout",
      title: "Lösung 2: Eine Spalte, keine Bilder, Tabellen oder Textfelder",
      blocks: [
        {
          type: "p",
          text: `Dieselbe Workday-Seite sagt, dass das, was der Leser herausholt, vom Layout und der Wortreihenfolge der Datei abhängt und dass Dateien ohne Bilder am besten funktionieren ([Workday-Dokumentation](${WORKDAY_PARSING})). Eine zweispaltige Vorlage, eine Seitenleiste mit deinen Kenntnissen oder Jobs in einer Tabelle können alle in der falschen Reihenfolge herauskommen. Das gilt auch für das Bewerbungsfoto in einer Seitenleiste: Für Online-Formulare lässt du es besser weg.`,
        },
        {
          type: "p",
          text: `Wenn dein Lebenslauf mit einem Design-Tool gebaut ist, mach eine schlichte einspaltige Kopie nur für Bewerbungsportale. Die kostenlosen [Lebenslauf-Vorlagen](${SEO_PATHS.resumeTemplates}) enthalten zwei einspaltige Formate, die du als PDF herunterladen kannst. [Kann ein ATS PDF, Canva oder zweispaltige Lebensläufe lesen?](${blogPath("can-ats-read-pdf")}) erklärt, was bei welchem Layout schiefgeht.`,
        },
      ],
    },
    {
      id: "fix-3-headers-dates",
      title: "Lösung 3: Klare Job-Überschriften und einfache Daten",
      blocks: [
        {
          type: "p",
          text: "Diese Lösung steht nicht in Workdays Dokumentation; sie ist der Rat, den Bewerber und Karriereberatungen am häufigsten geben. Ein Leser muss herausfinden, wo ein Job endet und der nächste beginnt, und stützt sich dafür auf Jobtitel, Arbeitgeber und Zeitraum.",
        },
        {
          type: "ul",
          items: [
            "Schreib Titel, Arbeitgeber und Zeitraum jedes Jobs in eine oder zwei eigene Zeilen, immer in derselben Reihenfolge.",
            "Schreib Daten überall gleich: „03/2023 bis heute“ oder „03/2023 bis 05/2025“. Vermeide Jahreszeiten und reine Jahreszahlen.",
            "Wenn du zwei Rollen in einer Firma hattest, gib jeder ihren eigenen Titel und Zeitraum.",
            "Nutze schlichte Abschnittsüberschriften: Berufserfahrung, Ausbildung, Kenntnisse. Bei englischen Stellen: Experience, Education, Skills.",
          ],
        },
      ],
    },
    {
      id: "fix-4-file",
      title: "Lösung 4: Ein PDF mit echtem Text oder eine DOCX-Datei",
      blocks: [
        {
          type: "p",
          text: `Öffne dein PDF und versuch, einen Satz zu markieren. Wenn das nicht geht, ist die Datei ein Bild von Text, und Leser können nichts daraus holen. Die Lever-Hilfe sagt dasselbe über den eigenen Leser: Er kann keine Bilder lesen und wahrscheinlich keine Datei, deren Text du nicht markieren kannst ([Lever-Hilfe](${LEVER_PARSING})). Exportiere neu aus Word oder Google Docs oder lade stattdessen eine DOCX-Datei hoch.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Lade deine Datei in den kostenlosen Lebenslauf-Check und sieh den Text, den Bewerbersoftware daraus liest, in der Reihenfolge, in der sie ihn liest. Wenn deine Jobs dort durcheinander herauskommen, bringt Workday sie wahrscheinlich auch durcheinander.",
        },
      ],
    },
    {
      id: "fix-5-check-each-page",
      title: "Lösung 5: Prüf jede ausgefüllte Seite, bevor du auf Weiter klickst",
      blocks: [
        {
          type: "p",
          text: "Auch eine saubere Datei braucht einen Check. Achte auf der Seite My Experience auf Folgendes:",
        },
        {
          type: "ul",
          items: [
            "Zwei Jobs zu einem zusammengelegt oder ein Job in zwei zerlegt.",
            "Aufzählungspunkte in der Beschreibung des falschen Jobs.",
            "Ein aktueller Job mit Enddatum oder ein früherer Job als aktuell markiert.",
            "Abschluss und Studienfach leer. Das sind oft Auswahllisten, die Leser meist nicht ausfüllen.",
            "Name, E-Mail oder Telefonnummer von der falschen Stelle übernommen.",
          ],
        },
        {
          type: "p",
          text: "Korrigiere sie direkt auf der Seite. Was der Recruiter liest, ist oft das Formular, nicht deine Datei.",
        },
      ],
    },
    {
      id: "fix-6-copy-paste-block",
      title: "Lösung 6: Halte einen Textblock zum Kopieren bereit",
      blocks: [
        {
          type: "p",
          text: "Workday-Formulare fragen jedes Mal dasselbe. Leg eine einfache Textnotiz an, in der jeder Job und jede Antwort in der Reihenfolge des Formulars steht, und kopier Feld für Feld.",
        },
        {
          type: "example",
          title: "Ein Job, bereit zum Einfügen",
          context: "Erfundene Angaben; setz deine eigenen ein",
          text: "Jobtitel: Kundenservice-Mitarbeiterin | Firma: Brightline Software GmbH | Ort: Berlin | Von: 04/2023 | Bis: heute | Beschreibung: Rund 40 Chat- und E-Mail-Tickets am Tag für eine Terminplanungs-App beantwortet. 12 Hilfeartikel geschrieben, die das Team bis heute in Antworten verlinkt. Drei neue Kolleginnen in unser Ticket-Tool eingearbeitet.",
          why: "Jedes Teil passt zu einem Workday-Feld, die Daten haben ein einheitliches Format, und die Beschreibung lässt sich sauber in ein Feld einfügen.",
        },
        {
          type: "p",
          text: "Schreib deine Standardantworten in dieselbe Notiz: Arbeitserlaubnis, Visum, Kündigungsfrist, Gehaltsvorstellung, wie du auf die Stelle aufmerksam geworden bist. Beantworte sie jedes Mal gleich.",
        },
      ],
    },
    {
      id: "fix-7-extension",
      title: "Lösung 7: Nutze ein Autofill-Tool, das Workday kennt",
      blocks: [
        {
          type: "p",
          text: "Das allgemeine Autofill im Browser wurde für Bestellseiten gebaut, nicht für mehrseitige Bewerbungsformulare, und rät deshalb oft falsch. Wenn es auf einer Workday-Seite immer wieder die falschen Felder füllt, schalte es für diese Seite aus und kopier stattdessen aus deinem Textblock.",
        },
        {
          type: "p",
          text: `Otto für Chrome ist für diese Formulare gebaut. Mit ${PLANS.pro.name} füllt Fill with Otto Bewerbungen in Workday, Greenhouse, Lever und Ashby aus deinem Lebenslauf und deinen gespeicherten Antworten aus. Alles, wobei es unsicher ist, wartet auf dich, Fragen zur Selbstauskunft und Einwilligung überlässt es dir, und es klickt nie auf Absenden ([Pläne ansehen](/pricing)). Das Badge und der Abgleich deiner Kenntnisse in Otto für Chrome sind kostenlos ([kostenlose Tools](${SEO_PATHS.freeTools})).`,
        },
      ],
    },
    {
      id: "when-the-site-is-broken",
      title: "Wenn es nicht an dir liegt: Der Leser der Karriereseite streikt",
      blocks: [
        {
          type: "p",
          text: `Manchmal ist das Lesen von Lebensläufen auf der Seite eines Arbeitgebers kaputt oder abgeschaltet. Die University of Nevada etwa hat einen Hinweis veröffentlicht, dass das Auslesen von Lebensläufen auf ihrer Karriereseite nichts ausfüllte, und Bewerber gebeten, ihre Angaben von Hand einzugeben ([Hinweis](${NEVADA_NOTICE})). Wenn eine saubere, einspaltige Datei gar nichts ausfüllt, lass das Autofill weg und nimm „Apply Manually“ (manuell bewerben), wenn die Seite das anbietet.`,
        },
      ],
    },
    {
      id: "keep-a-list",
      title: "Jeder Arbeitgeber heißt ein neues Workday-Konto",
      blocks: [
        {
          type: "p",
          text: `Jeder Arbeitgeber betreibt seine eigene Workday-Seite, also legst du meist für jede Firma ein Konto an und lädst deinen Lebenslauf neu hoch. Workday hat ein wiederverwendbares [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) angekündigt, das Standardfelder aus gespeicherten Angaben füllt und Anfang 2027 kommen soll. Bis dahin führ eine Liste, wo du dich beworben hast und mit welcher Login-E-Mail. Die [kostenlose Google-Sheets-Vorlage](${blogPath("job-application-tracker-google-sheets")}) hat eine Spalte für das Bewerbermanagementsystem, und [Workday-Bewerbungsstatus erklärt](${blogPath("workday-application-status")}) zeigt, was du nach der Bewerbung siehst.`,
        },
        {
          type: "p",
          text: `Mehr dazu, was Workdays Dokumentation über Lebensläufe sagt, steht im [Workday-Ratgeber](${atsPath("workday")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Warum füllt Workday meine Kenntnisse nicht aus?",
      answer:
        "Workdays Lebenslauf-Leser füllt die Felder Skills und Languages laut Workdays eigenem Admin-Handbuch nicht aus. Tipp sie selbst ein, in der Schreibweise der Stellenanzeige.",
    },
    {
      question: "Warum legt Workday meine Jobs zusammen oder zerlegt sie?",
      answer:
        "Der Leser erkennt am Layout, an Titeln und Daten, wo ein Job beginnt. Spalten, Tabellen und gemischte Datumsformate verwirren ihn. Eine einspaltige Datei mit einer klaren Zeile aus Titel, Arbeitgeber und Zeitraum für jeden Job löst das meist.",
    },
    {
      question: "Soll ich bei Workday ein PDF oder eine Word-Datei hochladen?",
      answer:
        "Beides funktioniert, wenn der Text echt ist. Prüf, ob du den Text in deinem PDF markieren kannst; wenn nicht, lade eine DOCX-Datei hoch. Wenn die Stellenanzeige ein Format verlangt, nimm das.",
    },
    {
      question: "Kann ich Workdays Autofill überspringen?",
      answer:
        "Meist ja. Viele Workday-Karriereseiten bieten eine Option wie Apply Manually an, und du kannst deinen Lebenslauf trotzdem anhängen. Das dauert länger, aber du hast jedes Feld selbst in der Hand.",
    },
    {
      question: "Schadet ein falsch ausgefülltes Formular meiner Bewerbung?",
      answer:
        "Es kann, wenn du die Fehler stehen lässt, denn Recruiter lesen oft das ausgefüllte Formular. Prüf jede Seite, bevor du auf Weiter klickst, und korrigiere, was falsch herausgekommen ist.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "can-ats-read-pdf",
    "workday-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
