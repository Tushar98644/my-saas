import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const UW_STATUSES = "https://www.washington.edu/jobs/after-applying/";
const UW_MADISON_VIEW =
  "https://hr.wisc.edu/hr-guides/for-hr-professionals/candidate-view-by-job-application-status/";
const UW_PROCESS =
  "https://hr.uw.edu/talent/hiring-process/workday-recruiting-job-aids/job-application-business-process/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";
const WORKDAY_KNOCKOUT =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";

const article: BlogArticle = {
  slug: "workday-application-status",
  title: "Workday-Bewerbungsstatus: Was er bedeutet",
  crumb: "Workday-Status erklärt",
  description:
    "Was Workday-Status wie Submitted, In Process und No Longer Under Consideration bedeuten, mit Quellen von Arbeitgebern, und was du jeweils tun kannst.",
  topic: "Bewerbung",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Ein Workday-Status zeigt, wo deine Bewerbung im Ablauf eines einzelnen Arbeitgebers steht. Eine Entscheidung verrät er selten, und jeder Arbeitgeber wählt die Wörter, die du siehst, selbst. So liest du sie, mit den Leitfäden zweier Arbeitgeber im direkten Vergleich.",
  top: {
    kind: "checklist",
    title: "Deinen Status in 30 Sekunden lesen",
    intro:
      "Die Wörter unterscheiden sich je nach Arbeitgeber, also such dir die Zeile, die deinem Status am nächsten kommt. Die ganze Tabelle und die Quellen stehen weiter unten.",
    items: [
      "Submitted oder Received: Sie ist angekommen. Bewegt hat sie noch niemand. Warte.",
      "In Process, In Progress oder Under Review: Sie steckt irgendwo in den Schritten des Arbeitgebers, vor oder nach einem Vorstellungsgespräch. Warte etwa zwei Wochen und fass dann einmal nach.",
      "Under Consideration oder Sent to the hiring team: Sie hat die erste Prüfung überstanden. Behalte deine E-Mails und deine Aufgaben in Candidate Home im Blick.",
      "Interview, Assessment oder Offer: Ein Mensch hat etwas damit gemacht. Prüf deine E-Mails und jede Aufgabe, die die Seite dir stellt.",
      "Not Selected, No Longer Under Consideration, Completed oder Process Complete: Diese Stelle ist für dich erledigt. Bewirb dich dort auf andere Stellen, wenn sie passen.",
      "Withdrawn oder Withdrew: Du oder jemand in deinem Namen hat die Bewerbung zurückgezogen.",
      "Fehlt oder ist leer: Die Stelle wurde vielleicht gestrichen oder offline genommen. Schau im Tab Inactive nach, bevor du etwas annimmst.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "Die kurze Antwort: gleiche Software, andere Wörter",
      blocks: [
        {
          type: "p",
          text: "Workday ist Software, die jeder Arbeitgeber auf seine eigene Art einrichtet. Jeder entscheidet, welche Schritte eine Stelle durchläuft und welches Label du bei jedem Schritt siehst. „In Process“ bei der einen Firma und „In Progress“ bei der anderen können also dasselbe bedeuten, und ein Label kann mehrere Schritte abdecken. Auf deutschsprachigen Karriereseiten stehen die Labels oft auf Deutsch; die Logik ist dieselbe.",
        },
        {
          type: "p",
          text: "Zwei staatliche Universitäten in den USA, die über Workday einstellen, veröffentlichen, was ihre Bewerber sehen. Nebeneinander gestellt zeigen sie, wie sehr sich die Wörter unterscheiden:",
        },
        {
          type: "table",
          caption: "Was Bewerber bei zwei Arbeitgebern mit Workday sehen",
          head: ["Wo du stehst", "University of Washington", "University of Wisconsin–Madison"],
          rows: [
            [
              "Gerade beworben",
              "In Progress (HR prüft die Mindestanforderungen)",
              "Submitted (die Phase Review)",
            ],
            [
              "Nach der ersten Prüfung",
              "Sent to dept (der Hiring Manager hat sie)",
              "In Progress (jede spätere aktive Phase, auch Vorstellungsgespräche)",
            ],
            ["Abgelehnt", "Not selected", "Completed, verschoben in den Tab Inactive"],
            [
              "Stelle gestrichen",
              "Recruitment Canceled",
              "Completed, verschoben in den Tab Inactive",
            ],
            ["Du hast zurückgezogen", "Withdrew", "Withdrew"],
          ],
        },
        {
          type: "p",
          text: `Quellen: die [Seite der University of Washington zur Zeit nach der Bewerbung](${UW_STATUSES}) und der [Leitfaden der UW–Madison dazu, was Bewerber sehen](${UW_MADISON_VIEW}). Beachte: „In Progress“ heißt bei der einen „gerade angekommen“ und bei der anderen „erste Prüfung bestanden“.`,
        },
      ],
    },
    {
      id: "status-decoder",
      title: "Workday-Status, einer nach dem anderen",
      blocks: [
        {
          type: "p",
          text: "Das sind die Labels, nach denen am häufigsten gefragt wird. „Meist“ ist in dieser Tabelle wörtlich gemeint: Die genaue Bedeutung legt die Einrichtung deines Arbeitgebers fest.",
        },
        {
          type: "table",
          caption: "Häufige Workday-Status und was du tun kannst",
          head: ["Status", "Was er meist bedeutet", "Was du jetzt tust"],
          rows: [
            [
              "Submitted, Application Received",
              "Deine Bewerbung ist angekommen und wartet auf die erste Prüfung.",
              "Noch nichts. Erledige jede Aufgabe, die die Seite in Candidate Home anzeigt.",
            ],
            [
              "In Process, In Progress",
              "Du bist in einem aktiven Schritt. Bei manchen Arbeitgebern ist das die erste Prüfung, bei anderen alles bis zum Angebot.",
              "Warte. Wenn zwei Wochen ohne Neuigkeiten vergehen, schick eine kurze Nachfass-E-Mail.",
            ],
            [
              "Under Review",
              "Jemand prüft die Bewerbungen für diese Stelle, oft anhand der Mindestanforderungen.",
              "Warte. Prüf, ob Telefonnummer und E-Mail im Konto stimmen.",
            ],
            [
              "Under Consideration, Sent to dept",
              "Du hast die erste Prüfung bestanden, und das einstellende Team sieht deine Bewerbung.",
              "Bereite dich vor: Lies Anzeige und Lebenslauf noch einmal und halte dein Telefon griffbereit.",
            ],
            [
              "Interview, Screen, Assessment",
              "Ein Mensch hat dich in diesen Schritt verschoben. Vorstellungsgespräche werden oft per E-Mail vereinbart, außerhalb von Workday.",
              "Prüf Posteingang und Spam-Ordner und jede Aufgabe in Candidate Home.",
            ],
            [
              "Offer, Background Check, Ready for Hire",
              "Du bist am Ende des Prozesses.",
              "Achte auf das Angebot oder Formulare und antworte schnell.",
            ],
            [
              "Not Selected, No Longer Under Consideration",
              "Du bist für diese Stelle raus. Das kann bei jedem Schritt passieren.",
              "Mach weiter und bewirb dich dort auf andere passende Stellen.",
            ],
            [
              "Completed, Process Complete",
              "Der Prozess ist für dich beendet: abgelehnt, oder die Stelle wurde geschlossen oder gestrichen.",
              "Betrachte sie als erledigt, außer eine E-Mail sagt etwas anderes.",
            ],
            [
              "Withdrawn, Withdrew",
              "Die Bewerbung wurde zurückgezogen, meist von dir.",
              "Wenn du das nicht warst, kontaktiere den Recruiter.",
            ],
            [
              "Leer oder fehlt",
              "Die Stelle wurde wahrscheinlich geschlossen, gestrichen oder offline genommen.",
              "Schau im Tab Inactive nach und betrachte sie dann als erledigt.",
            ],
          ],
        },
        {
          type: "note",
          text: "Große Arbeitgeber veröffentlichen oft einen kurzen Statusleitfaden für Bewerber, wie die beiden oben. Such nach dem Firmennamen plus „Bewerbungsstatus“ oder „application status“, bevor du rätst.",
        },
      ],
    },
    {
      id: "in-process-after-interview",
      title: "„In Process“ vor und nach dem Vorstellungsgespräch",
      blocks: [
        {
          type: "p",
          text: "**Vor einem Vorstellungsgespräch** heißt „In Process“ meist, dass deine Bewerbung im Stapel liegt, der gesichtet wird. Entschieden ist noch nichts.",
        },
        {
          type: "p",
          text: `**Nach einem Vorstellungsgespräch** bleibt dasselbe Label oft stehen, während das Team andere Leute trifft, Referenzen einholt oder die Freigabe für ein Angebot besorgt. An der UW–Madison zum Beispiel sehen Bewerber in jeder aktiven Phase nach der ersten Prüfung dasselbe „In Progress“ ([Quelle](${UW_MADISON_VIEW})). Ein Gespräch, eine Referenzprüfung und ein Angebot in Arbeit sehen von deiner Seite genau gleich aus.`,
        },
        {
          type: "p",
          text: "Nach einem Gespräch sagt dir die E-Mail des Recruiters also mehr als das Portal. Wenn er dir einen Termin für eine Rückmeldung genannt hat, warte bis zum Tag danach und fass dann einmal nach.",
        },
      ],
    },
    {
      id: "why-it-sits-still",
      title: "Warum ein Status wochenlang stillstehen kann",
      blocks: [
        {
          type: "ul",
          items: [
            "**Ein Mensch bewegt ihn, kein Timer.** Das Label ändert sich, wenn ein Recruiter dich in die nächste Phase schiebt. Hat er die Stelle diese Woche nicht geöffnet, ändert sich nichts.",
            `**Eine Änderung schickt dir nicht immer eine Nachricht.** Der Leitfaden der UW–Madison sagt den eigenen Mitarbeitern, dass eine Statusänderung, selbst eine Absage oder das Schließen der Stelle, dem Bewerber nichts schickt, außer sie schreiben eine Nachricht ([Quelle](${UW_MADISON_VIEW})).`,
            "**Die Stelle bleibt offen, während Bewerbungen gesammelt werden.** Viele Teams warten auf einen ganzen Schwung, bevor sie überhaupt lesen. Frühe Bewerber warten so manchmal am längsten.",
            `**Die übrigen werden am Ende geschlossen.** An der University of Washington werden Bewerber, die noch in den ersten beiden Phasen warten, eine Woche nachdem jemand Ready for hire erreicht hat, automatisch abgelehnt ([Quelle](${UW_PROCESS})). Das ist ein Grund, warum ein „Not selected“ Wochen nach der Bewerbung kommen kann.`,
          ],
        },
      ],
    },
    {
      id: "process-complete",
      title: "Was „Process Complete“ oder „Completed“ bedeutet",
      blocks: [
        {
          type: "p",
          text: "Meist heißt es, dass der Prozess für dich vorbei ist. An der UW–Madison deckt „Completed“ jedes Ende einer Bewerbung ab, außer dem Zurückziehen: Du wurdest abgelehnt, oder die Stelle wurde gestrichen. Die Stelle wandert dann auch in deinen Tab Inactive.",
        },
        {
          type: "p",
          text: "Wenn eine E-Mail dazu kam, lies sie zuerst: „Wir haben uns für andere Kandidaten entschieden“ ist ein Nein für diese Stelle, „die Stelle wurde gestrichen“ heißt, dass niemand sie bekommen hat. Keins von beiden hindert dich daran, dich wieder bei derselben Firma zu bewerben.",
        },
      ],
    },
    {
      id: "what-to-do-when",
      title: "Was du an Tag 7, 14 und 30 tust",
      blocks: [
        {
          type: "ol",
          items: [
            "**Tag 7:** Für diese Stelle nichts. Prüf, ob du jede Aufgabe in Candidate Home erledigt hast, etwa Formulare oder einen Test. Bewirb dich weiter woanders.",
            "**Tag 14:** Wenn sich der Status nicht bewegt hat und du einen Recruiter oder Hiring Manager findest, schick eine kurze Nachricht mit Stellentitel und Ausschreibungsnummer (in Candidate Home oder der Anzeige oft als R-irgendwas angezeigt).",
            "**Tag 30:** Plane so, als wäre es ein Nein, auch wenn das Portal noch In Process zeigt. Wenn sie sich doch melden, ist eine gute Nachricht trotzdem eine gute Nachricht.",
          ],
        },
      ],
    },
    {
      id: "find-the-recruiter",
      title: "So findest du den Recruiter für eine Workday-Stelle",
      blocks: [
        {
          type: "ul",
          items: [
            "**Lies die Anzeige noch einmal.** Manche nennen unten einen Recruiter oder ein Team-Postfach.",
            "**Such auf LinkedIn oder Xing** nach dem Firmennamen plus „Recruiter“ oder „Talent Acquisition“ und such jemanden, der für dieses Team oder diesen Standort einstellt.",
            "**Prüf die E-Mails, die du schon bekommen hast.** Die Eingangsbestätigung kommt manchmal von einer namentlich genannten Person oder hat eine Antwortadresse.",
            "**Fass dich kurz.** Nenn die Stelle und die Ausschreibungsnummer, schreib eine Zeile dazu, warum du passt, und frag nach dem Stand. Eine Nachricht, keine Serie.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Jeder Arbeitgeber ist eine eigene Workday-Seite, also führ eine Liste",
      blocks: [
        {
          type: "p",
          text: `Jeder Arbeitgeber betreibt seine eigene Workday-Karriereseite, und du meldest dich meist bei jeder einzeln an. Es gibt in Workday keine Seite, die alle deine Bewerbungen bei verschiedenen Firmen auflistet. Workday hat ein wiederverwendbares [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) angekündigt, das Anfang 2027 kommen soll, aber auch dann bewirbst du dich weiter auf der Seite des jeweiligen Arbeitgebers.`,
        },
        {
          type: "p",
          text: `Führ also deine eigene Liste: Firma, Stelle, Ausschreibungsnummer, Bewerbungsdatum und Datum zum Nachfassen. Unsere [kostenlose Google-Sheets-Vorlage](${blogPath("job-application-tracker-google-sheets")}) hat diese Spalten schon, und der [Workday-Ratgeber](${atsPath("workday")}) zeigt, was Workdays eigene Dokumentation über das Lesen deines Lebenslaufs sagt.`,
        },
        {
          type: "p",
          text: `Oder lass Otto die Liste führen. Der [Bewerbungs-Tracker](${SEO_PATHS.applicationTracker}) verfolgt in einem kostenlosen Konto ${TRACKER_LIMITS.free} Bewerbung mit Erinnerung zum Nachfassen. Mit ${PLANS.pro.name} verfolgt er bis zu ${TRACKER_LIMITS.pro.toLocaleString("de")} und verschiebt jede Karte, wenn deine Bewerbungs-E-Mails eintreffen. ${PLANS.pro.name} schaltet außerdem Fill with Otto in Otto für Chrome frei, das Workday- und Greenhouse-Formulare aus deinem Lebenslauf ausfüllt, damit du sie prüfst und selbst absendest ([Pläne ansehen](/pricing)).`,
        },
      ],
    },
    {
      id: "fast-rejections",
      title: "Absage innerhalb von Minuten?",
      blocks: [
        {
          type: "p",
          text: `Ein „Not Selected“ direkt nach der Bewerbung kommt meist von einer Regel zu deinen Formularantworten, nicht von einem Menschen, der deinen Lebenslauf liest. [Laut Workday-Dokumentation](${WORKDAY_KNOCKOUT}) können Arbeitgeber Regeln einrichten, die Bewerber automatisch ablehnen, etwa alle, die im Land der Stelle nicht arbeiten dürfen. Lies, [warum Sofort-Absagen passieren](${blogPath("instant-rejection-knockout-questions")}), bevor du dich das nächste Mal bewirbst.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Wenn Workday dein Formular mit falschen Jobs oder Daten gefüllt hat, prüf deine Datei im kostenlosen Lebenslauf-Check. Er zeigt den Text, den Bewerbersoftware aus deinem Lebenslauf liest, damit du siehst, was schiefgelaufen ist.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Was bedeutet „In Process“ bei Workday?",
      answer:
        "Deine Bewerbung ist in einem aktiven Schritt des Ablaufs beim Arbeitgeber. Je nachdem, wie er Workday eingerichtet hat, ist das die erste Prüfung oder irgendein Schritt bis zum Angebot. Es ist also weder ein Ja noch ein Nein.",
    },
    {
      question: "Kann ich sehen, ob jemand meine Workday-Bewerbung geöffnet hat?",
      answer:
        "Nein. Candidate Home zeigt einen Status, nicht, wer deine Bewerbung wann angesehen hat. Eine Statusänderung ist das einzige Zeichen, das du bekommst, und manche Arbeitgeber ändern ihn erst am Ende.",
    },
    {
      question: "Heißt eine Statusänderung, dass ich abgelehnt wurde?",
      answer:
        "Nicht für sich allein. Ein Wechsel von Submitted zu In Process heißt meist, dass du weitergekommen bist. Labels wie Not Selected, No Longer Under Consideration oder Completed sind die, die bedeuten, dass die Stelle für dich erledigt ist.",
    },
    {
      question: "Wie lange bleibt eine Workday-Bewerbung auf In Process?",
      answer:
        "Dafür gibt es keine feste Zeit. Es hängt davon ab, wie viele sich beworben haben und wie schnell das Team arbeitet. Wenn zwei Wochen ohne Neuigkeiten vergehen, fass einmal nach und bewirb dich in der Zwischenzeit weiter woanders.",
    },
    {
      question: "Warum ist meine Bewerbung in den Tab Inactive gewandert?",
      answer:
        "Bei Arbeitgebern, die die Standardansicht von Workday nutzen, wandert eine Stelle nach Inactive, wenn deine Bewerbung endet: Du wurdest abgelehnt, hast zurückgezogen, oder die Stelle wurde gestrichen.",
    },
    {
      question: "Schickt Workday mir eine E-Mail, wenn sich mein Status ändert?",
      answer:
        "Nicht immer. Mindestens ein Arbeitgeber sagt seinen Mitarbeitern in seinem Leitfaden, dass eine Statusänderung dem Bewerber nichts schickt, außer sie schreiben eine Nachricht. Schau also ab und zu ins Portal.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "workday-resume-autofill-not-working",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
