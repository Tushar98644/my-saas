import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";

const article: BlogArticle = {
  slug: "quantify-resume-without-numbers",
  title: "Erfolge im Lebenslauf messbar machen, ohne Zahlen",
  crumb: "Erfolge messbar machen",
  description:
    "Keine Umsätze, keine KPIs? So machst du Erfolge im Lebenslauf trotzdem messbar: was du in sechs Berufen zählen kannst, ehrliche Schätzungen und Beispiele.",
  topic: "Lebenslauf",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Jeder Ratgeber sagt „Nenne Zahlen“. Das ist leicht gesagt, wenn du im Vertrieb arbeitest. Auch ohne Bericht vom Chef gibt es Zahlen: wie viele Menschen du betreut hast, wie oft, wie groß, wie schnell. Hier steht, wo du sie findest und was du schreibst, wenn es wirklich keine gibt.",
  top: {
    kind: "checklist",
    title: "Fünf Arten von Zahlen, die du schon hast",
    intro:
      "Geh deinen letzten Job mit diesen fünf Fragen durch. Schreib jede Antwort auf, auch grobe, bevor du die erste Zeile formulierst.",
    items: [
      "Wie viele: betreute Menschen, gelöste Tickets, eingeräumte Artikel, unterrichtete Schüler, versorgte Patienten, bearbeitete Akten.",
      "Wie oft: pro Schicht, pro Tag, pro Woche, jedes Quartal.",
      "Wie groß: Budget, Klassengröße, Teamgröße, Ladenfläche, Zahl der Standorte, Umfang einer Liste oder Datenbank.",
      "Wie schnell: Bearbeitungszeit, eingesparte Zeit, eingehaltene Fristen, wie schnell man dir mehr Verantwortung gab.",
      "Rang oder Auswahl: beste Verkäuferin im zwölfköpfigen Team, ausgewählt für die Einarbeitung neuer Kollegen, für eine zweite Saison zurückgeholt.",
    ],
  },
  sections: [
    {
      id: "number-finder",
      title: "Zahlenfinder: was du in sechs Berufen zählen kannst",
      blocks: [
        {
          type: "p",
          text: "Such deinen Beruf oder den ähnlichsten und sieh nach, was sich dort meist zählen lässt. Die Beispielzeilen sind erfunden und zeigen nur die Form.",
        },
        {
          type: "table",
          caption: "Was du zählen kannst, nach Beruf",
          head: ["Beruf", "Was du zählen kannst", "Beispielzeile (erfunden)"],
          rows: [
            [
              "Einzelhandel",
              "Kunden pro Schicht, Kassenumsätze, eingeräumte Artikel, bearbeitete Retouren, Teamgröße",
              "Rund 120 Kunden pro Schicht an der meistbesuchten Kasse der Filiale bedient",
            ],
            [
              "Pflege",
              "Patienten pro Schicht, Betten der Station, Aufnahmen, eingearbeitete Pflegekräfte",
              "5 bis 6 Patienten pro Schicht auf einer chirurgischen Station mit 32 Betten versorgt",
            ],
            [
              "Lehramt",
              "Schüler, Klassen, Jahrgangsstufen, Elterngespräche, betreute Projekte",
              "Biologie in 4 Klassen der 9. Jahrgangsstufe unterrichtet, rund 110 Schüler im Jahr",
            ],
            [
              "Kundenservice",
              "Tickets pro Tag, Kanäle, Antwortzeit, geschriebene Hilfeartikel",
              "Rund 40 Chat- und E-Mail-Tickets pro Tag zu 2 Produkten gelöst",
            ],
            [
              "Gastronomie",
              "Gedecke pro Abend, Tische, Veranstaltungen, eingearbeitetes Personal",
              "60 bis 80 Gedecke pro Abend in einem Restaurant mit 90 Plätzen serviert",
            ],
            [
              "Softwareentwicklung",
              "Nutzer, Anfragen, Build- oder Ladezeit, Störungen, betreute Services",
              "Den nächtlichen Build für ein Team aus 20 Entwicklern von rund 40 auf 15 Minuten verkürzt",
            ],
          ],
        },
      ],
    },
    {
      id: "ranges-and-estimates",
      title: "Spannen und ehrliche Schätzungen sind in Ordnung",
      blocks: [
        {
          type: "p",
          text: "Für eine Zahl brauchst du keinen Bericht. Du musst sie nur erklären können. „Rund 40 Tickets am Tag“ ist ehrlich, wenn ein normaler Tag so aussah. Spannen („5 bis 6 Patienten“), runde Zahlen („rund 300 Follower“) und Untergrenzen („mehr als 200 Veranstaltungen“) funktionieren alle.",
        },
        {
          type: "p",
          text: "**Der Gesprächstest:** Wenn dich jemand im Vorstellungsgespräch fragt „Woher kommt diese Zahl?“, kannst du in einem Satz antworten? „Meist hatte ich fünf oder sechs Patienten, im Nachtdienst mehr“ besteht den Test. Eine Zahl, die du nicht erklären kannst, gehört nicht in den Lebenslauf.",
        },
      ],
    },
    {
      id: "before-and-after",
      title: "Vorher und nachher",
      blocks: [
        {
          type: "note",
          text: "Diese Zeilen sind erfunden. Nimm die Form als Vorbild und setz deine eigenen, echten Zahlen ein.",
        },
        {
          type: "example",
          title: "Einzelhandel",
          context: "Verkäuferin",
          text: "Vorher: Zuständig für Kundenberatung und Ordnung im Laden. Nachher: Rund 120 Kunden pro Schicht beraten und jede Woche 6 Gänge für neue Ware umgebaut.",
          why: "Aus „zuständig für“ wird, was du getan hast, mit wie viel und wie oft.",
        },
        {
          type: "example",
          title: "Assistenz",
          context: "Büro und Verwaltung",
          text: "Vorher: Terminverwaltung für die Geschäftsführung. Nachher: Kalender von 3 Führungskräften verwaltet, rund 25 Termine pro Woche über 2 Zeitzonen geplant.",
          why: "Die Aufgabe bleibt gleich; der Umfang macht sie greifbar.",
        },
        {
          type: "example",
          title: "Lehramt",
          context: "Lehrkraft an einer Mittelschule",
          text: "Vorher: Leitung einer Nachmittags-AG. Nachher: Eine Programmier-AG gegründet, die im ersten Jahr von 6 auf 22 Schüler gewachsen ist.",
          why: "Eine Zahl vorher und nachher zeigt Wachstum, ganz ohne Prüfungsergebnis.",
        },
        {
          type: "example",
          title: "Kundenservice",
          context: "Support-Mitarbeiter",
          text: "Vorher: Hilfeartikel geschrieben. Nachher: 12 Hilfeartikel zu Rechnungsfragen geschrieben, die das Team jetzt in Antworten verlinkt, statt alles neu zu tippen.",
          why: "Wie viele, plus wer deine Arbeit nutzt, ersetzt eine Kennzahl, die du nicht hast.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Wenn es wirklich keine Zahl gibt",
      blocks: [
        {
          type: "p",
          text: "Manche Arbeit lässt sich schlecht zählen. Konkret wird eine Zeile trotzdem, und zwar mit einem dieser Punkte:",
        },
        {
          type: "ul",
          items: [
            "**Umfang:** wen oder was es betraf. „für alle 4 Regionalbüros“, „für die ganze Schule“.",
            "**Wer es nutzt:** „eine Checkliste, die jede neue Kollegin am ersten Tag bekommt“.",
            "**Vorher und nachher:** „die Papierliste durch ein gemeinsames Formular ersetzt, seitdem sind Räume nie mehr doppelt gebucht“.",
            "**Lob oder Auswahl:** „ausgewählt, um neue Mitarbeiter einzuarbeiten“, „im Quartalsbericht zum Kundenfeedback namentlich erwähnt“.",
            "**Premieren:** „als Erste im Team …“, „das erste Abholregal für Online-Bestellungen in der Filiale eingerichtet“.",
          ],
        },
        {
          type: "p",
          text: "Ein Hinweis für Deutschland: Was Vorgesetzte über dich geschrieben haben, steht oft im Arbeitszeugnis. Gute Formulierungen von dort zeigen dir, welche Leistungen andere bemerkt haben, und das sind oft die besten Zeilen für deinen Lebenslauf.",
        },
      ],
    },
    {
      id: "words-that-hide",
      title: "Wörter, die verbergen, was du getan hast",
      blocks: [
        {
          type: "p",
          text: "Fehlt eine Zahl, steckt oft ein vages Verb dahinter. Diese Formulierungen beschreiben eine Rolle, keine Handlung, also gibt es nichts zu zählen:",
        },
        {
          type: "table",
          caption: "Vage Anfänge und was du stattdessen schreibst",
          head: ["Statt", "Schreib, was du wirklich getan hast"],
          rows: [
            [
              "Zuständig für die Dienstplanung",
              "Dienstpläne für 14 Teilzeitkräfte in 3 Schichten erstellt",
            ],
            [
              "Beim Launch unterstützt",
              "Die Launch-E-Mails geschrieben und Fragen am ersten Tag beantwortet",
            ],
            ["Kunden betreut", "Rund 50 Anrufe am Tag zu Bestellungen und Retouren beantwortet"],
            [
              "An der Website mitgearbeitet",
              "Die Kontaktseite neu gebaut und 30 defekte Links repariert",
            ],
            [
              "In die Personalauswahl eingebunden",
              "10 Bewerber interviewt und ihre Fachtests betreut",
            ],
          ],
        },
        {
          type: "p",
          text: `Wenn die Handlung immer noch schwer zu fassen ist, schreib auf, was du an einem normalen Dienstag gemacht hast, Stunde für Stunde. In den Antworten stecken meist Zahlen. Du passt deinen Lebenslauf an eine bestimmte Stelle an? [Lebenslauf mit ChatGPT anpassen](${blogPath("tailor-resume-with-chatgpt")}) zeigt, wie du diese Zeilen in die Worte der Stellenanzeige bringst, ohne etwas zu erfinden.`,
        },
      ],
    },
    {
      id: "not-every-line",
      title: "Nicht jede Zeile braucht eine Zahl",
      blocks: [
        {
          type: "p",
          text: "Ein Lebenslauf, in dem jede Zeile mit einer Zahl endet, liest sich wie eine Tabelle und lädt zur Frage ein, welche davon geschönt sind. Setz Zahlen dort ein, wo sie Größe oder Ergebnisse zeigen. Andere Zeilen dürfen schlicht eine Fähigkeit, ein Tool oder eine Verantwortung nennen. Ein paar starke, wahre Zahlen pro Job sind besser als eine Zahl in jeder Zeile.",
        },
        {
          type: "p",
          text: `Wie das auf einer ganzen Seite aussieht, zeigen die [Lebenslauf-Beispiele](${SEO_PATHS.resumeExamples}), etwa für den [Kundenservice](${examplePath("customer-support")}) oder die [Assistenz](${examplePath("administrative-assistant")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Teste jetzt drei Zeilen",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Füge drei Zeilen aus deinem Lebenslauf in den kostenlosen Check für Lebenslauf-Zeilen ein. Er zeigt, welche schwach beginnen, kein Ergebnis nennen oder auf Floskeln setzen.",
        },
        {
          type: "p",
          text: `Du willst Hilfe beim Umschreiben der schwachen Zeilen? Ein kostenloses Otto-Konto enthält ${PLANS.free.limits.fix} KI-Verbesserungen pro Monat im [Lebenslauf-Generator](${SEO_PATHS.resumeBuilder}); ${PLANS.pro.name} enthält ${PLANS.pro.limits.fix}. Prüf jeden Vorschlag daran, was wirklich passiert ist, bevor du ihn übernimmst.`,
        },
        {
          type: "p",
          text: `Prüf danach die ganze Datei mit dem kostenlosen [Lebenslauf-Check](${SEO_PATHS.resumeChecker}) und sieh, welchen Text Bewerbersoftware daraus liest.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Wie mache ich Erfolge messbar, wenn mein Job keine Zahlen hat?",
      answer:
        "Zähl, was du bearbeitet hast: Menschen, Aufgaben, Artikel oder Anfragen, und wie oft. Wenn sich nichts gut zählen lässt, beschreib den Umfang, wer deine Arbeit nutzt oder was sich danach geändert hat.",
    },
    {
      question: "Darf ich Zahlen im Lebenslauf schätzen?",
      answer:
        "Ja, wenn die Schätzung ehrlich ist und du sie erklären kannst. Schreib „rund“, eine Spanne oder „mehr als“. Runde nicht über das hinaus, was eine normale Woche wirklich hergab.",
    },
    {
      question: "Was, wenn meine Zahlen vertraulich sind?",
      answer:
        "Beschreib die Größenordnung ohne die Zahl: „für den größten Kunden des Unternehmens“, „ein siebenstelliges Budget“, wenn das öffentlich bekannt ist, oder eine relative Veränderung wie „die Wartezeit etwa halbiert“.",
    },
    {
      question: "Wie viele Zeilen im Lebenslauf sollten Zahlen enthalten?",
      answer:
        "Es gibt keine feste Zahl. Ziel sind ein paar starke Zahlen bei jedem jüngeren Job, dort, wo sie Größe oder Ergebnisse zeigen. Die übrigen Zeilen beschreiben Fähigkeiten ganz schlicht.",
    },
    {
      question: "Ist „zuständig für“ im Lebenslauf schlecht?",
      answer:
        "Es ist schwach, weil es eine Pflicht nennt, nicht was du daraus gemacht hast. Ersetze es durch ein Verb und das Ergebnis: „Dienstpläne für 14 Mitarbeiter erstellt“ statt „Zuständig für die Dienstplanung“.",
    },
  ],
  tools: ["bulletChecker", "resumeChecker", "aiResumeCheck"],
  related: [
    "tailor-resume-with-chatgpt",
    "entry-level-jobs-requiring-experience",
    "can-ats-read-pdf",
  ],
};

export default article;
