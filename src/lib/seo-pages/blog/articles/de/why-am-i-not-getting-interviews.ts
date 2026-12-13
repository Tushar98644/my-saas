import { FREE_JOB_MATCHES, PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const GREENHOUSE_FILTERING =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const WORKDAY_HIREDSCORE =
  "https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html";
const ASHBY_REVIEW = "https://docs.ashbyhq.com/ai-assisted-application-review";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const WORKDAY_KNOCKOUT =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";
const GREENHOUSE_AFTER_APPLY =
  "https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job";

const article: BlogArticle = {
  slug: "why-am-i-not-getting-interviews",
  title: "Keine Einladungen zum Gespräch? Der 10-Minuten-Check",
  crumb: "Keine Einladungen zum Gespräch",
  description:
    "Keine Einladung zum Vorstellungsgespräch? Vier kostenlose Checks in 10 Minuten: Liest Software deinen Lebenslauf, zeigt er Ergebnisse, passt er zur Stelle?",
  topic: "Jobsuche",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Wenn Bewerbungen rausgehen und nichts zurückkommt, liegt es meist an einem von vier Dingen: Software kann deine Datei nicht lesen, deine Zeilen zeigen keine Ergebnisse, dein Lebenslauf zeigt die Muss-Kriterien der Stelle nicht, oder du zielst auf die falsche Ebene. Alle vier kannst du in etwa zehn Minuten kostenlos testen.",
  top: {
    kind: "checklist",
    title: "Der 10-Minuten-Check",
    intro:
      "Nimm eine Stelle, die du wirklich willst, und mach diese vier Checks der Reihe nach. Hör beim ersten auf, der durchfällt, behebe das Problem und mach dann mit dem nächsten weiter.",
    items: [
      "Kann Software deine Datei lesen? Lade sie in den kostenlosen Lebenslauf-Check und vergleiche den Text, den er herausliest, mit dem, was du geschrieben hast. (2 Minuten)",
      "Zeigen deine Zeilen Ergebnisse? Füge deine Zeilen in den kostenlosen Check für Lebenslauf-Zeilen ein und schreib die markierten um. (3 Minuten)",
      "Zeigt dein Lebenslauf die Muss-Kriterien dieser Stelle? Füge die Anzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein und lies die fehlenden Fähigkeiten. (3 Minuten)",
      "Zielst du auf die richtige Ebene? Füge die Anzeige in den kostenlosen Stellenanzeigen-Check ein und sieh, was ähnliche offene Stellen verlangen. (2 Minuten)",
    ],
  },
  sections: [
    {
      id: "start-with-your-numbers",
      title: "Fang mit deinen Zahlen an",
      blocks: [
        {
          type: "p",
          text: "Bevor du etwas änderst, zähl für den letzten Monat zwei Dinge: wie viele Bewerbungen du verschickt hast und wie viele eine Antwort von einem Menschen bekommen haben (eine E-Mail vom Recruiter, ein kurzes Telefonat, eine Einladung zum Vorstellungsgespräch). Automatische Eingangsbestätigungen zählen nicht. Das Muster zeigt dir, wo du zuerst suchen solltest.",
        },
        {
          type: "table",
          caption: "Worauf dein Muster meist hinweist",
          head: ["Was du siehst", "Wahrscheinliche Ursache", "Fang an mit"],
          rows: [
            [
              "Gar keine Antworten, egal bei welcher Art von Stelle",
              "Die Datei, die Zeilen oder die Passung",
              "Checks 1, 2 und 3",
            ],
            [
              "Absagen innerhalb von Minuten oder Stunden",
              "Eine Antwort im Bewerbungsformular, nicht dein Lebenslauf",
              "Die Formularantworten bei Check 3",
            ],
            [
              "Anrufe vom Recruiter, aber danach keine Vorstellungsgespräche",
              "Ebene, Gehalt oder wie du deine Geschichte erzählst",
              "Check 4, dann deine Selbstpräsentation",
            ],
            [
              "Antworten nur bei einer Art von Stelle",
              "Dort passt du besser",
              "Bewirb dich auf mehr Stellen dieser Art",
            ],
          ],
        },
        {
          type: "p",
          text: `Noch etwas solltest du ausschließen: Manche Anzeigen sind gar keine echten offenen Stellen. Wenn die Stille vor allem von ein paar Firmen kommt, die dieselbe Stelle immer wieder ausschreiben, lies, [wie du einen Ghost Job erkennst](${blogPath("is-it-a-ghost-job")}).`,
        },
      ],
    },
    {
      id: "check-1-reading",
      title: "Check 1: Kann Software deine Datei lesen?",
      blocks: [
        {
          type: "p",
          text: "Bewerbermanagementsysteme (ATS) kopieren den Text aus deiner Datei in ihre eigenen Felder, und Recruiter durchsuchen dann diesen Text. Wenn die Kopie durcheinander ist, sieht dich ein Recruiter, der nach deinen Fähigkeiten sucht, vielleicht nie. Die Hersteller sagen das offen:",
        },
        {
          type: "ul",
          items: [
            `**Greenhouse** kann keine Lebensläufe über 2,5 MB lesen, und Spalten, Tabellen und Kontaktdaten in Kopfzeile, Fußzeile oder Textfeld bringen es durcheinander ([Greenhouse-Hilfe](${GREENHOUSE_PARSE})).`,
            `**Lever** kann keine Bilder lesen und wahrscheinlich keine Datei, deren Text du nicht markieren kannst ([Lever-Hilfe](${LEVER_PARSING})).`,
            `**Workday** sagt, dass das, was es liest, vom Layout und der Wortreihenfolge der Datei abhängt, und dass Dateien ohne Bilder am besten funktionieren ([Workday-Dokumentation](${WORKDAY_PARSING})).`,
          ],
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Lade deinen Lebenslauf in den kostenlosen Lebenslauf-Check. Prüf, ob Name, E-Mail und Telefonnummer oben stehen und ob jeder Jobtitel neben seiner Firma und seinem Zeitraum steht. Wenn zwei Spalten vermischt herauskommen, ist das deine erste Baustelle.",
        },
        {
          type: "p",
          text: "Die üblichen Lösungen: eine Spalte, Kontaktdaten im Haupttext statt in der Kopfzeile, kein Text in Bildern und ein PDF, das aus einem Textprogramm exportiert wurde, kein Scan. Lädst du Anschreiben, Lebenslauf und Zeugnisse hoch, nutze dafür die vorgesehenen Felder, damit der Lebenslauf als Lebenslauf gelesen wird.",
        },
      ],
    },
    {
      id: "check-2-lines",
      title: "Check 2: Zeigen deine Zeilen Ergebnisse?",
      blocks: [
        {
          type: "p",
          text: "Sobald ein Mensch deinen Lebenslauf öffnet, hat jede Zeile ein paar Sekunden, um zu sagen, was du getan hast und was daraus wurde. Zeilen, die nur Aufgaben aufzählen („Zuständig für Kunden-E-Mails“), lesen sich wie die aller anderen.",
        },
        {
          type: "example",
          title: "Vorher und nachher",
          context: "Eine erfundene Zeile aus dem Kundenservice",
          text: "Vorher: Zuständig für die Beantwortung von Kundentickets. Nachher: Rund 60 Tickets am Tag per E-Mail und Chat beantwortet und 12 Hilfeartikel geschrieben, die wiederkehrende Fragen zu Rechnungen reduziert haben.",
          why: "Die zweite Version beginnt mit dem, was du getan hast, nennt den Umfang und endet mit einem Ergebnis, das einer Führungskraft wichtig ist.",
        },
        {
          type: "p",
          text: `Der kostenlose [Check für Lebenslauf-Zeilen](${SEO_PATHS.bulletChecker}) markiert Zeilen, die schwach beginnen, kein Ergebnis nennen oder auf Floskeln setzen. Ein einfaches Muster zum Umschreiben findest du in der [XYZ-Formel mit 30 Beispielen](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "check-3-must-haves",
      title: "Check 3: Zeigt dein Lebenslauf die Muss-Kriterien der Stelle?",
      blocks: [
        {
          type: "p",
          text: "Die meisten Stellenanzeigen haben drei bis sechs echte Anforderungen, versteckt zwischen den Kann-Kriterien. Bewerbersoftware prüft sie meist einzeln:",
        },
        {
          type: "ul",
          items: [
            `Im Stichwortfilter von Greenhouse zählt ein Wort in deiner Bewerbung nur, wenn es genau dem Suchwort des Recruiters entspricht ([Greenhouse-Hilfe](${GREENHOUSE_FILTERING})).`,
            `Wenn ein Arbeitgeber die neuere Bewertung von Workday HiredScore einschaltet, prüft sie jede genannte Qualifikation einzeln gegen deinen Lebenslauf ([Workday Release Notes](${WORKDAY_HIREDSCORE})).`,
            `Mit eingeschaltetem AI Review markiert Ashby jedes Kriterium des Teams als erfüllt, nicht erfüllt oder offen ([Ashby-Dokumentation](${ASHBY_REVIEW})).`,
          ],
        },
        {
          type: "p",
          text: "Jedes Muss-Kriterium, das du wirklich erfüllst, braucht also eine Zeile, die es belegt, in den Worten der Anzeige. Wenn die Anzeige „Stakeholder-Management“ sagt und dein Lebenslauf „mit anderen Teams zusammengearbeitet“, findet dich eine Suche nach der Formulierung der Anzeige nicht.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge die Stellenanzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein. Er zeigt, welche Fähigkeiten die Anzeige nennt und welche dein Lebenslauf zeigt, sodass du die Lücken auf einen Blick siehst.",
        },
        {
          type: "note",
          text: `**Prüf auch deine Formularantworten.** Viele Systeme lassen Arbeitgeber Bewerbungen automatisch ablehnen, je nach Antwort auf Ja/Nein-Fragen, etwa zur Arbeitserlaubnis oder einer nötigen Zulassung ([Greenhouse](${GREENHOUSE_AUTO_REJECT}), [Workday](${WORKDAY_KNOCKOUT})). Kommt die Absage innerhalb von Stunden, liegt es oft an einer Formularantwort, nicht an deinem Lebenslauf. Antworte ehrlich und jedes Mal gleich. Mehr in [Absage Minuten nach der Bewerbung](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "p",
          text: `Wie KI-Screening Anforderungen liest, steht in [Lebenslauf für KI-Screening schreiben](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "check-4-level",
      title: "Check 4: Zielst du auf die richtige Ebene?",
      blocks: [
        {
          type: "p",
          text: "Auch ein starker Lebenslauf bekommt keine Antworten, wenn er auf die falsche Ebene zielt: Senior-Stellen mit zwei Jahren Erfahrung oder Einstiegsstellen, die stillschweigend fünf erwarten. Lies in der Anzeige die Mindestjahre und die genannten Tools und vergleiche sie mit ähnlichen Stellen.",
        },
        {
          type: "p",
          text: `Der kostenlose [Stellenanzeigen-Check](${SEO_PATHS.jobPostChecker}) zeigt, wie viele Jahre ähnliche offene Stellen auf derselben Ebene verlangen und welche Fähigkeiten sie nennen. Verlangt diese Anzeige weit mehr als vergleichbare, ist sie vielleicht zu hoch gegriffen. Liegst du genau in der Mitte, liegt das Problem eher bei einem der ersten drei Checks. Einstiegsstellen sind ein Sonderfall; siehe [Einstiegsjobs, die Erfahrung verlangen](${blogPath("entry-level-jobs-requiring-experience")}).`,
        },
      ],
    },
    {
      id: "fewer-better-matched-jobs",
      title: "Bewirb dich auf weniger, besser passende Stellen",
      blocks: [
        {
          type: "p",
          text: `Mehr Bewerbungen lösen ein Passungsproblem selten; sie wiederholen es. Indeed rät bei Stille nach der Bewerbung selbst, sich auf weniger, besser passende Stellen zu konzentrieren, bei denen man die meisten Anforderungen erfüllt ([Indeed](${INDEED_GHOST_JOBS})).`,
        },
        {
          type: "p",
          text: `Otto liest offene Stellen direkt von den Karriereseiten der Arbeitgeber und sortiert sie nach deinem Lebenslauf. Ein kostenloses Konto zeigt deine ${FREE_JOB_MATCHES} besten Treffer; ${PLANS.pro.name} zeigt alle. Mit ${PLANS.pro.name} füllt Otto für Chrome außerdem Bewerbungsformulare in Greenhouse, Lever, Ashby und Workday aus deinem Lebenslauf und deinen gespeicherten Antworten aus, und du prüfst jede Antwort und klickst selbst auf Absenden. Was jeder Plan enthält, steht bei den [Preisen](/pricing).`,
        },
      ],
    },
    {
      id: "apply-early",
      title: "Bewirb dich, solange die Anzeige neu ist",
      blocks: [
        {
          type: "p",
          text: `Laut Greenhouse prüfen die meisten Recruiter Bewerbungen in der Reihenfolge, in der sie eingehen ([Greenhouse-Blog](${GREENHOUSE_AFTER_APPLY})). Eine Anzeige von dieser Woche lohnt deine Zeit mehr als eine von vor zwei Monaten, auch wenn die alte noch offen ist. Mehr zu Greenhouse in unserem [Greenhouse-Ratgeber](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "add-a-person",
      title: "Bring einen Menschen ins Spiel",
      blocks: [
        {
          type: "p",
          text: "Dein Lebenslauf muss nicht allein reisen. Such dir nach der Bewerbung den Recruiter oder den Hiring Manager des Teams, also die Führungskraft, die die Stelle besetzt, und schick eine kurze Nachricht. Eine Empfehlung von jemandem aus der Firma, selbst von jemandem, den du nur einmal getroffen hast, setzt einen Namen neben deine Bewerbung.",
        },
        {
          type: "example",
          title: "Eine Nachricht an den Hiring Manager",
          context: "Erfunden; ein oder zwei Tage nach der Bewerbung gesendet",
          text: "Guten Tag Frau Berger, ich habe mich gerade auf die Stelle als Data Analyst in Ihrem Team beworben. Seit zwei Jahren erstelle ich mit SQL und Looker die wöchentlichen Vertriebsberichte für einen regionalen Händler, was dem, was Ihre Anzeige beschreibt, sehr nahe kommt. Wenn es hilft, schicke ich Ihnen gern ein Beispiel-Dashboard. Viele Grüße, Sam Keller",
          why: "Sie nennt die Stelle, bringt einen Beleg, der zur Anzeige passt, und bietet etwas Nützliches an, ohne um ein Gespräch zu bitten.",
        },
        {
          type: "p",
          text: `Wenn nach ein, zwei Wochen keine Antwort kommt, nutze eine dieser [Vorlagen zum Nachfassen](${blogPath("follow-up-email-after-applying")}).`,
        },
      ],
    },
    {
      id: "track-and-adjust",
      title: "Halte alles fest und ändere eine Sache pro Woche",
      blocks: [
        {
          type: "p",
          text: `Führ jede Bewerbung auf einer Liste, mit Datum, Link zur Stelle, Version deines Lebenslaufs und jeder Antwort. Ändere jede Woche eine Sache (die Datei, deine obersten Zeilen, die Art von Stelle) und beobachte, ob sich die Antworten ändern. Wenn du alles auf einmal änderst, weißt du nicht, was gewirkt hat. Eine [kostenlose Vorlage zum Bewerbungen tracken](${blogPath("job-application-tracker-google-sheets")}) in Google Sheets reicht für den Anfang.`,
        },
        {
          type: "p",
          text: `Ottos [Bewerbungs-Tracker](${SEO_PATHS.applicationTracker}) verfolgt in einem kostenlosen Konto ${TRACKER_LIMITS.free} Bewerbung mit Erinnerung zum Nachfassen. ${PLANS.pro.name} verfolgt bis zu ${TRACKER_LIMITS.pro.toLocaleString("de")} und aktualisiert ihren Status aus deinen Bewerbungs-E-Mails.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Warum bekomme ich keine Einladungen, obwohl ich qualifiziert bin?",
      answer:
        "Qualifiziert sein und es zeigen sind zwei verschiedene Dinge. Die üblichen Lücken: Software liest deine Datei schlecht, dein Lebenslauf beschreibt die Fähigkeit mit anderen Worten als die Anzeige, oder eine Formularantwort hat dich aussortiert, bevor jemand deinen Lebenslauf gelesen hat. Mach die vier Checks oben mit einer Stelle, von der du weißt, dass du passt.",
    },
    {
      question: "Ab wie vielen Bewerbungen ohne Antwort stimmt etwas nicht?",
      answer:
        "Dafür gibt es keine offizielle Zahl. Wenn ein paar Wochen mit regelmäßigen, gut passenden Bewerbungen keine einzige Antwort von einem Menschen bringen, geh davon aus, dass bei den vier Checks etwas nicht stimmt, und teste es, bevor du mehr verschickst.",
    },
    {
      question: "Lehnen Bewerbermanagementsysteme Lebensläufe automatisch ab?",
      answer: `Meist über Formularantworten: Arbeitgeber können K.-o.-Fragen einrichten, die bestimmte Antworten automatisch ablehnen. Der Lebenslauf selbst wird meist gespeichert und durchsucht, und manche Systeme ergänzen KI-Bewertungen für Recruiter. Was die Dokumentation jedes Herstellers sagt, steht in [Wie du durch das ATS kommst](${blogPath("how-to-get-past-ats")}).`,
    },
    {
      question: "Bringt es wirklich etwas, sich früh zu bewerben?",
      answer:
        "Es kann. Laut Greenhouse prüfen die meisten Recruiter Bewerbungen in der Reihenfolge, in der sie eingehen. Wer sich in den ersten Tagen einer Anzeige bewirbt, hat also bessere Chancen, gelesen zu werden, bevor die engere Auswahl steht.",
    },
    {
      question: "Liegt es an meinem Lebenslauf oder am Arbeitsmarkt?",
      answer:
        "Es kann beides sein, aber du kannst nur eines davon ändern. Wenn deine Datei sauber gelesen wird, deine Zeilen Ergebnisse zeigen und dein Lebenslauf die Muss-Kriterien abdeckt, bleiben Zielauswahl und Timing: weniger, besser passende Stellen, früh beworben, mit einem Menschen im Spiel.",
    },
  ],
  tools: ["resumeChecker", "bulletChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "how-to-get-past-ats",
    "resume-for-ai-screening",
  ],
};

export default article;
