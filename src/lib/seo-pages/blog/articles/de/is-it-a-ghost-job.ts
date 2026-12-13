import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";
const FTC_JOB_SCAMS = "https://consumer.ftc.gov/articles/job-scams";
const ONTARIO_GUIDE =
  "https://www.ontario.ca/document/your-guide-employment-standards-act-0/requirements-related-publicly-advertised-job";
const LITTLER_ONTARIO =
  "https://www.littler.com/news-analysis/asap/canada-new-ontario-job-posting-requirements-force-january-1-2026";

const article: BlogArticle = {
  slug: "is-it-a-ghost-job",
  title: "Ghost Jobs erkennen: Stellt die Firma wirklich ein?",
  crumb: "Ist es ein Ghost Job?",
  description:
    "Woran du einen Ghost Job erkennst: sechs Checks vor der Bewerbung, von der Karriereseite des Unternehmens bis zu aktuellen Stellen, mit kostenlosen Tools.",
  topic: "Jobsuche",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Ein Ghost Job ist eine Stellenanzeige für eine Stelle, die das Unternehmen gar nicht wirklich besetzt oder in absehbarer Zeit nicht besetzen will. Von außen beweisen kannst du das nicht, aber sechs schnelle Checks zeigen dir, ob eine Anzeige deine beste Mühe wert ist oder nur eine Bewerbung in zwei Minuten.",
  top: {
    kind: "checklist",
    title: "Sechs Zeichen, dass die Stelle echt ist",
    intro:
      "Je mehr davon eine Anzeige erfüllt, desto wahrscheinlicher sucht gerade jemand. Eine Anzeige, die die meisten nicht erfüllt, verdient weniger deiner Zeit, nicht gar keine.",
    items: [
      "Dieselbe Stelle steht auf der eigenen Karriereseite des Unternehmens.",
      "Sie wurde vor Kurzem ausgeschrieben, nicht über Monate immer wieder neu eingestellt.",
      "Das Unternehmen hat in den letzten Wochen auch andere Stellen ausgeschrieben.",
      "Die Anzeige nennt ein Team, eine Führungskraft, einen Ort oder ein echtes Projekt, nicht nur allgemeine Aufgaben.",
      "Sie verlangt etwa dieselben Jahre und Fähigkeiten wie ähnliche offene Stellen.",
      "Es gibt eine Ansprechperson, etwa einen Recruiter oder die Führungskraft, die du fragen kannst.",
    ],
  },
  sections: [
    {
      id: "ghost-job-vs-scam",
      title: "Ghost Job oder Betrug? Unterschiedliche Risiken",
      blocks: [
        {
          type: "p",
          text: `Indeed beschreibt Ghost Jobs als Online-Stellenanzeigen für Stellen, die es nicht gibt, und zählt Stellen dazu, die Arbeitgeber in absehbarer Zeit nicht besetzen wollen ([Indeed](${INDEED_GHOST_JOBS})). Ein Ghost Job kostet dich Zeit. Ein Betrug ist schlimmer: Er soll dir Geld oder persönliche Daten abnehmen.`,
        },
        {
          type: "table",
          caption: "Wie sich die beiden unterscheiden",
          head: ["", "Ghost Job", "Fake-Job (Betrug)"],
          rows: [
            [
              "Wer ihn ausschreibt",
              "Ein echtes Unternehmen",
              "Jemand, der nur so tut, als stelle er ein",
            ],
            ["Was du verlierst", "Zeit und Hoffnung", "Geld, Identität oder Bankdaten"],
            [
              "Typische Zeichen",
              "Alt, neu eingestellt, vage, niemand antwortet",
              "Zahlen, um anzufangen, Gespräche nur per Chat, Schecks zum Einreichen, frühe Bitte um Ausweis",
            ],
            ["Was du tust", "Mit wenig Aufwand bewerben oder auslassen", "Nicht antworten; melden"],
          ],
        },
        {
          type: "p",
          text: `Wirkt eine Nachricht oder Anzeige merkwürdig, füge sie in den kostenlosen [Check für Fake-Jobs](${SEO_PATHS.scamCheck}) ein und sieh die Warnzeichen, bevor du antwortest. Die US-Verbraucherschutzbehörde FTC hat außerdem einen Ratgeber zu [Jobbetrug](${FTC_JOB_SCAMS}).`,
        },
        {
          type: "p",
          text: "Nicht jede stille Anzeige ist ein Ghost Job. Indeed nennt gewöhnliche Gründe, warum du nichts hörst: zu viele Bewerbungen, verschobene Zeitpläne, verzögerte Budgets und geänderte Pläne. Manche Arbeitgeber lassen auch absichtlich Daueranzeigen online, um das ganze Jahr einzustellen.",
        },
      ],
    },
    {
      id: "check-the-careers-page",
      title: "Check 1: Steht sie auf der Karriereseite des Unternehmens?",
      blocks: [
        {
          type: "p",
          text: "Jobbörsen kopieren Anzeigen voneinander, und Kopien bleiben oft online, nachdem das Unternehmen die Stelle geschlossen hat. Geh auf die Website des Unternehmens, such Karriere oder Jobs und dort den Stellentitel. Steht sie da, führt das Unternehmen sie zumindest noch. Steht sie nur auf einer Jobbörse, bewirb dich auf der Seite des Unternehmens, wenn du die Stelle dort findest, oder sieh die Kopie auf der Jobbörse skeptisch.",
        },
        {
          type: "p",
          text: "Ottos Stellen kommen von den eigenen Karriereseiten der Arbeitgeber (etwa ihren Seiten auf Greenhouse, Lever, Ashby und Workday), daher verlinkt eine Stelle, die du über Otto findest, auf die Anzeige des Unternehmens selbst.",
        },
      ],
    },
    {
      id: "check-the-date",
      title: "Check 2: Wie alt ist die Anzeige, und wurde sie neu eingestellt?",
      blocks: [
        {
          type: "p",
          text: "Such ein Veröffentlichungsdatum auf der Seite des Unternehmens, nicht nur das „vor 2 Tagen“ der Jobbörse, das womöglich ab dem Kopieren zählt. Eine Anzeige, die seit Monaten offen ist oder alle paar Wochen mit frischem Datum wieder auftaucht, ist entweder schwer zu besetzen oder wird gar nicht besetzt. Beides solltest du wissen, bevor du einen Abend in eine zugeschnittene Bewerbung steckst.",
        },
      ],
    },
    {
      id: "check-recent-hiring",
      title: "Check 3: Stellt das Unternehmen gerade überhaupt ein?",
      blocks: [
        {
          type: "p",
          text: "Ein Unternehmen mit Einstellungsstopp kann alte Anzeigen online haben. Eines, das diesen Monat mehrere neue Stellen ausgeschrieben hat, besetzt sie eher auch.",
        },
        {
          type: "p",
          text: `Ottos kostenlose Seite [Hiring-Signale](${SEO_PATHS.hiringSignals}) zeigt, welche Firmen in den letzten Wochen Stellen für eine Rolle oder Fähigkeit ausgeschrieben haben, gezählt von den Karriereseiten der Arbeitgeber. Such die Rolle, die du willst, und sieh nach, ob das Unternehmen auftaucht. Eine kurze Suche nach aktuellen Meldungen über Stellenabbau oder eine Finanzierungsrunde lohnt sich auch.`,
        },
      ],
    },
    {
      id: "check-the-post",
      title: "Check 4: Ist die Anzeige konkret, und verlangt sie Übliches?",
      blocks: [
        {
          type: "p",
          text: "Echte Stellen nennen meist etwas Greifbares: das Team, an wen die Rolle berichtet, eine Stadt oder Zeitzone, die eingesetzten Tools, ein Projekt. Eine Anzeige, die die Rolle in jedem Unternehmen beschreiben könnte, wurde vielleicht eher geschrieben, um Lebensläufe zu sammeln, als um einen Platz zu besetzen.",
        },
        {
          type: "p",
          text: `Prüf auch, ob sie ungefähr das verlangt, was ähnliche Stellen verlangen. Der kostenlose [Stellenanzeigen-Check](${SEO_PATHS.jobPostChecker}) zeigt, wie viele Jahre und welche Fähigkeiten ähnliche offene Anzeigen auf derselben Ebene nennen. Ein Junior-Titel, der acht Jahre Erfahrung verlangt, ist ein Zeichen, dass die Anzeige nicht mit Sorgfalt geschrieben wurde.`,
        },
      ],
    },
    {
      id: "ask-a-person",
      title: "Check 5: Gibt es jemanden, den du fragen kannst?",
      blocks: [
        {
          type: "p",
          text: "Nennt die Anzeige oder die Karriereseite einen Recruiter oder eine Ansprechperson, frag direkt. Eine Zeile reicht:",
        },
        {
          type: "example",
          title: "Eine Frage an den Recruiter",
          context: "Erfunden; vor der Bewerbung geschickt",
          text: "Guten Tag Frau Yilmaz, mich interessiert die Stelle als Operations Analyst auf Ihrer Karriereseite. Bevor ich mich bewerbe: Führt das Team dafür noch aktiv Gespräche? Viele Grüße, Alex Becker",
          why: "Sie ist höflich und in einer Zeile zu beantworten, und ein echter Recruiter mit einer offenen Stelle sagt meist Ja und erzählt dir, wen er sucht.",
        },
      ],
    },
    {
      id: "rules-on-ghost-jobs",
      title: "Sind Ghost Jobs verboten?",
      blocks: [
        {
          type: "p",
          text: `In den meisten Ländern gibt es keine Regel dagegen. Eine Ausnahme, die wir geprüft haben: In Ontario, Kanada, müssen Arbeitgeber mit 25 oder mehr Beschäftigten in öffentlichen Stellenanzeigen, die ab dem 1. Januar 2026 veröffentlicht werden, angeben, ob es um eine bestehende offene Stelle geht, und Bewerbern nach einem Gespräch innerhalb von 45 Tagen nach dem letzten Gespräch sagen, ob eine Entscheidung gefallen ist ([Regierung von Ontario](${ONTARIO_GUIDE}), [Littler](${LITTLER_ONTARIO})).`,
        },
        {
          type: "p",
          text: "Vorschläge anderswo kommen und gehen, prüf also die Regeln in deinem eigenen Land, bevor du dich auf eine verlässt.",
        },
      ],
    },
    {
      id: "apply-anyway",
      title: "Solltest du dich trotzdem bewerben?",
      blocks: [
        {
          type: "p",
          text: "Oft ja, aber mit weniger Aufwand. Besteht eine Anzeige die meisten Checks nicht, schick deinen starken Standard-Lebenslauf und mach weiter; spar dir zugeschnittene Bewerbungen und ein eigenes Anschreiben für Anzeigen, die bestehen. So kostet dich ein Ghost Job Minuten statt eines Abends.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge bei Anzeigen, die bestehen, die Anzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein und sieh, welche ihrer Fähigkeiten dein Lebenslauf zeigt, bevor du etwas anpasst.",
        },
        {
          type: "p",
          text: `Hörst du auch auf echte Anzeigen nichts, liegt das Problem vielleicht am Lebenslauf, nicht am Markt: Mach [die Lebenslauf-Diagnose in 10 Minuten](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Was ist ein Ghost Job?",
      answer:
        "Eine Stellenanzeige für eine Stelle, die das Unternehmen nicht aktiv besetzt oder in absehbarer Zeit nicht besetzen will. Das kann eine alte Anzeige sein, die nie entfernt wurde, eine, die online bleibt, um Lebensläufe zu sammeln, oder eine Stelle, die nach der Ausschreibung auf Eis gelegt wurde.",
    },
    {
      question: "Wie erkenne ich, ob ein Unternehmen wirklich einstellt?",
      answer:
        "Prüf, ob die Stelle auf der eigenen Karriereseite des Unternehmens steht, ob sie vor Kurzem ausgeschrieben wurde und ob das Unternehmen zuletzt auch andere Stellen ausgeschrieben hat. Ottos kostenlose Seite Hiring-Signale zeigt, welche Firmen in den letzten Wochen Stellen für eine Rolle ausgeschrieben haben.",
    },
    {
      question: "Gibt es Ghost Jobs auf LinkedIn und Indeed?",
      answer:
        "Jede Jobbörse kann sie haben, denn Jobbörsen kopieren Anzeigen und lassen sie womöglich online, nachdem das Unternehmen die Stelle geschlossen hat. Der schnellste Weg, das zu prüfen, ist die Karriereseite des Unternehmens.",
    },
    {
      question: "Ist ein Ghost Job dasselbe wie ein Fake-Job?",
      answer:
        "Nein. Ein Ghost Job kommt von einem echten Unternehmen, das die Stelle nicht besetzt. Ein Fake-Job ist Betrug, der dir Geld oder persönliche Daten abnehmen soll. Verlangt jemand früh, dass du zahlst, einen Scheck einreichst oder Bankdaten teilst, hör auf und prüf das.",
    },
    {
      question: "Sind Ghost Jobs verboten?",
      answer:
        "Meist nicht. Ontario in Kanada verlangt inzwischen von Arbeitgebern mit 25 oder mehr Beschäftigten, in einer öffentlichen Anzeige anzugeben, ob es um eine bestehende offene Stelle geht. Prüf die Regeln in deinem Land, denn sie ändern sich.",
    },
  ],
  tools: ["scamCheck", "jobMatch", "resumeChecker"],
  related: [
    "entry-level-jobs-requiring-experience",
    "why-am-i-not-getting-interviews",
    "follow-up-email-after-applying",
  ],
};

export default article;
