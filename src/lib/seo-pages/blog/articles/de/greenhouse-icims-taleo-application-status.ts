import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const TALEO_STATUSES =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html";
const TALEO_COMPLETED =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html";
const TALEO_PRESCREENING =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html";
const SAP_CANDIDATE_LABEL = "https://userapps.support.sap.com/sap/support/knowledge/en/2536174";
const SAP_DISQUALIFIER = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const GREENHOUSE_INQUIRIES =
  "https://support.greenhouse.io/hc/en-us/articles/360037854231-Candidate-inquiries-about-application-status";
const GREENHOUSE_MYGREENHOUSE =
  "https://support.greenhouse.io/hc/en-us/articles/35745912017435-MyGreenhouse-Application-Tracking";
const GREENHOUSE_INTERVIEW_PLAN =
  "https://support.greenhouse.io/hc/en-us/articles/115002194903-Interview-plan-overview";
const ICIMS_HELP = "https://team.icims.com/jobseekerhelp";
const ICIMS_AUTOMATION = "https://www.icims.com/blog/recruiting-process-automation/";
const LEVER_AI = "https://www.lever.co/ai-features";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ASHBY_SPAM = "https://docs.ashbyhq.com/job-board-application-spam-protection";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";

const article: BlogArticle = {
  slug: "greenhouse-icims-taleo-application-status",
  title: "Greenhouse, iCIMS und Taleo: Bewerbungsstatus erklärt",
  crumb: "Bewerbungsstatus erklärt",
  description:
    "Was der Bewerbungsstatus in Greenhouse, iCIMS, Taleo, SuccessFactors, Lever und Ashby bedeutet, laut den Herstellern selbst, und was du bei jedem tust.",
  topic: "Bewerbung",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Die meisten Bewerbungsstatus sagen dir, wo deine Bewerbung liegt, nicht, was jemand entschieden hat. Jeder Arbeitgeber benennt seine Schritte selbst, deshalb kann dasselbe Label bei zwei Firmen Verschiedenes heißen. Hier steht, was die Dokumentation der Systeme selbst sagt, und was du als Nächstes tust.",
  top: {
    kind: "checklist",
    title: "Auf welchem System läuft diese Stelle?",
    intro:
      "Sieh dir die Adresse der Bewerbungsseite selbst an, nicht die Startseite der Karriereseite. Der erste Treffer verrät dir das System.",
    items: [
      "boards.greenhouse.io oder job-boards.greenhouse.io: Greenhouse",
      "jobs.lever.co: Lever",
      "jobs.ashbyhq.com: Ashby",
      "myworkdayjobs.com: Workday",
      "icims.com irgendwo in der Adresse: iCIMS",
      "taleo.net: Oracle Taleo",
      "successfactors.com oder successfactors.eu: SAP SuccessFactors",
      "Immer noch unsicher? Die Fußzeile des Formulars oder die Datenschutzerklärung nennt oft die Software.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "Die kurze Antwort: Der Status ist das Label des Arbeitgebers",
      blocks: [
        {
          type: "p",
          text: `Bewerbermanagementsysteme (ATS) lassen jeden Arbeitgeber die Wörter wählen, die du siehst. Laut Oracles Taleo-Dokumentation können Administratoren die Status anpassen, die Bewerbern angezeigt werden ([Oracle-Dokumentation](${TALEO_STATUSES})). SAP SuccessFactors führt zu jedem Status ein internes Label und ein eigenes Label für Bewerber ([SAP-Hinweis](${SAP_CANDIDATE_LABEL})). Deshalb siehst du auf deutschen Karriereseiten oft deutsche Labels wie „In Bearbeitung“. Und die Hersteller selbst sagen dir nicht mehr:`,
        },
        {
          type: "ul",
          items: [
            `Greenhouse sagt, es sei „ausschließlich ein Verarbeiter von Bewerbungen“, und gibt den Status keiner Bewerbung weiter; es verweist dich an das Unternehmen ([Greenhouse-Hilfe](${GREENHOUSE_INQUIRIES})).`,
            `iCIMS sagt, du kannst deinen Status in deinem Bewerber-Dashboard sehen, und Fragen dazu gehen an das Unternehmen, bei dem du dich beworben hast ([iCIMS-Hilfe für Bewerber](${ICIMS_HELP})).`,
          ],
        },
        {
          type: "p",
          text: "Lies einen Status also als „wo meine Unterlagen liegen“, und eine E-Mail von einem Menschen als die eigentliche Nachricht.",
        },
      ],
    },
    {
      id: "status-table",
      title: "Status nach System",
      blocks: [
        {
          type: "table",
          caption: "Was jeder Status bedeutet, laut Hersteller, wo er es sagt",
          head: ["System", "Status, den du siehst", "Was er bedeutet", "Was du tust"],
          rows: [
            [
              "Greenhouse",
              "Active (in MyGreenhouse)",
              "Deine Bewerbung ist offen. Jede Bewerbung beginnt als aktiv.",
              "Etwa zwei Wochen warten, dann nachfragen",
            ],
            [
              "Greenhouse",
              "Inactive (in MyGreenhouse)",
              "Sind Status eingeschaltet, wird sie inaktiv, sobald eine Absage-E-Mail rausgeht, oder vier Tage nach dem Absagedatum, wenn keine geschickt wurde.",
              "Weitermachen; nur nach einem Gespräch um Feedback bitten",
            ],
            [
              "iCIMS",
              "Under Review, Under Consideration, In Progress",
              "Labels, die der Arbeitgeber für seine eigenen Schritte gewählt hat. Sie bestätigen nicht, dass ein Mensch deine Unterlagen gelesen hat.",
              "Nach etwa zwei Wochen nachfragen",
            ],
            [
              "Taleo",
              "Draft",
              "Du hast die Bewerbung angefangen, aber nicht abgeschickt.",
              "Fertig machen und abschicken, sonst zählt sie nicht",
            ],
            [
              "Taleo",
              "Complete oder Completed",
              "Du hast die Bewerbung ausgefüllt und auf Submit geklickt. Über eine Prüfung oder Entscheidung sagt das nichts.",
              "Datum notieren und warten",
            ],
            [
              "Taleo",
              "Withdrawn",
              "Du hast die Bewerbung zurückgezogen.",
              "Nur neu bewerben, wenn die Stelle noch offen ist",
            ],
            [
              "SuccessFactors",
              "Das eigene Label des Arbeitgebers",
              "Jeder Status hat ein Bewerber-Label, das der Arbeitgeber schreibt, getrennt von dem, das Recruiter sehen.",
              "Wie bei iCIMS: ein Schritt, keine Entscheidung",
            ],
            [
              "Lever, Ashby",
              "Meist keiner",
              "In ihrer öffentlichen Dokumentation haben wir keine Statusseite für Bewerber gefunden, also ist die E-Mail dein Status.",
              "Posteingang und Spam-Ordner im Blick behalten",
            ],
          ],
        },
        {
          type: "p",
          text: `Quellen: [MyGreenhouse Application Tracking](${GREENHOUSE_MYGREENHOUSE}), [Oracle Taleo: Status von Bewerbungen](${TALEO_STATUSES}), [Oracle: was eine abgeschlossene Bewerbung ist](${TALEO_COMPLETED}).`,
        },
      ],
    },
    {
      id: "greenhouse",
      title: "Greenhouse: Application Review und MyGreenhouse",
      blocks: [
        {
          type: "p",
          text: `Jede Stelle in Greenhouse beginnt mit der Phase Application Review und endet mit der Phase Offer; die Schritte dazwischen legt der Arbeitgeber fest ([Greenhouse-Hilfe](${GREENHOUSE_INTERVIEW_PLAN})). In Application Review sichten Recruiter die Bewerbungen, und dort können auch automatische Regeln Personen weiterschieben oder ablehnen.`,
        },
        {
          type: "p",
          text: "Hast du dich über eine Greenhouse-Jobseite beworben, zeigt dir ein kostenloses MyGreenhouse-Konto deine Bewerbungen an einem Ort. Laut Greenhouse erscheint eine Bewerbung standardmäßig als aktiv und wird nach einer Absage inaktiv, und Bewerber werden über die Änderung nicht benachrichtigt. Eine inaktive Bewerbung ohne E-Mail heißt also meist, dass der Arbeitgeber sie für dich geschlossen hat.",
        },
        {
          type: "p",
          text: `Mehr dazu, wie Greenhouse Lebensläufe liest und durchsucht, steht in unserem [Greenhouse-Ratgeber](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "icims",
      title: "iCIMS: Under Review, Under Consideration und der Rest",
      blocks: [
        {
          type: "p",
          text: "iCIMS veröffentlicht keine feste Liste von Bewerberstatus, weil jeder Arbeitgeber seine eigenen festlegt. Seiten, die behaupten, „Under Consideration“ komme immer vor oder nach „Under Review“, raten; die Reihenfolge hängt davon ab, wie das Unternehmen seine Schritte gebaut hat.",
        },
        {
          type: "ul",
          items: [
            "**Worauf du dich verlassen kannst:** Der Status hat sich geändert, also hat jemand oder etwas deine Bewerbung bewegt.",
            "**Worauf nicht:** dass ein Recruiter sie gelesen hat oder dass eine Entscheidung bevorsteht.",
            `**Was hilft:** Arbeitgeber in iCIMS können K.-o.-Fragen einbauen, die Bewerber schon beim Absenden aussortieren ([iCIMS-Blog](${ICIMS_AUTOMATION})). Kommt eine Absage schnell, sieh dir zuerst deine Antworten im Formular an.`,
          ],
        },
        {
          type: "p",
          text: `Was iCIMS sonst dokumentiert, steht im [iCIMS-Ratgeber](${atsPath("icims")}).`,
        },
      ],
    },
    {
      id: "taleo",
      title: "Taleo: Was „Completed“ heißt und was nicht",
      blocks: [
        {
          type: "p",
          text: `Oracle definiert eine abgeschlossene Bewerbung als eine, bei der die Person die Bewerbung ausgefüllt und auf Submit geklickt hat ([Oracle-Dokumentation](${TALEO_COMPLETED})). Mehr bedeutet es nicht. Es ist kein Zeichen, dass die Stelle besetzt ist oder du abgelehnt wurdest.`,
        },
        {
          type: "p",
          text: `Zwei Fakten zu Taleo zählen mehr als der Status. Ausschlussfragen müssen beantwortet werden, und deine Antworten können dich automatisch ausschließen. Arbeitgeber können außerdem Fähigkeiten und Fragen als Required markieren, und Recruiter können sich nur die Personen anzeigen lassen, die jede Required-Anforderung erfüllen ([Oracle-Dokumentation](${TALEO_PRESCREENING})).`,
        },
        {
          type: "p",
          text: `Mehr in unserem [Taleo-Ratgeber](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "successfactors-lever-ashby",
      title: "SuccessFactors, Lever und Ashby",
      blocks: [
        {
          type: "ul",
          items: [
            `**SAP SuccessFactors:** Der Status, den du siehst, ist das Bewerber-Label, das der Arbeitgeber geschrieben hat. Eine falsche Antwort auf eine Ausschlussfrage lehnt dich automatisch ab, und Arbeitgeber können für bewertete Fragen eine Mindestpunktzahl festlegen ([SAP-Hinweis](${SAP_DISQUALIFIER})). Siehe den [SuccessFactors-Ratgeber](${atsPath("successfactors")}).`,
            `**Lever:** Recruiter sehen womöglich einen Talent-Fit-Wert dafür, wie gut deine Fähigkeiten passen, und Lever sagt, dass Recruiter die letzte Entscheidung treffen ([Lever](${LEVER_AI})). Siehe den [Lever-Ratgeber](${atsPath("lever")}).`,
            `**Ashby:** Arbeitgeber können Regeln festlegen, die eine Bewerbung beim Absenden anhand der Formularantworten automatisch ablehnen, und die E-Mail kann tagelang zurückgehalten werden ([Ashby-Dokumentation](${ASHBY_AUTO_REJECT})). Siehe den [Ashby-Ratgeber](${atsPath("ashby")}).`,
          ],
        },
        {
          type: "note",
          text: `**„Als Spam markiert“ bei Ashby.** Ashby kann prüfen, ob ein Mensch oder ein Bot ein Bewerbungsformular abgeschickt hat, und die Dokumentation warnt, dass eine strenge Einstellung dazu führen kann, dass Ashby Bewerbungen echter Kandidaten ablehnt ([Ashby-Dokumentation](${ASHBY_SPAM})). Geht ein Formular nicht durch, versuch es später noch einmal, und klappt es dann immer noch nicht, schreib dem Recruiter des Unternehmens eine E-Mail mit dem Link zur Stelle.`,
        },
      ],
    },
    {
      id: "silent-rejections",
      title: "Warum die Absage spät oder nie kommt",
      blocks: [
        {
          type: "p",
          text: `Funkstille heißt nicht immer, dass du noch im Rennen bist. Ashby lässt Arbeitgeber Absage-E-Mails tagelang zurückhalten, Workables K.-o.-Antworten schließen dich aus, ohne es dir zu sagen ([Workable-Hilfe](${WORKABLE_KNOCKOUT})), und wo ein Arbeitgeber die MyGreenhouse-Status einschaltet, markiert Greenhouse eine Bewerbung vier Tage nach einer Absage als inaktiv, auch wenn keine E-Mail rausging. Viele Arbeitgeber schicken nie eine.`,
        },
        {
          type: "p",
          text: `Workday hat eigene Status; siehe [Workday: was dein Bewerbungsstatus bedeutet](${blogPath("workday-application-status")}). Für jedes System listet die [Übersicht der Bewerbersysteme](${SEO_PATHS.ats}), was der jeweilige Hersteller dokumentiert.`,
        },
      ],
    },
    {
      id: "what-to-do",
      title: "Was du bei jedem Status tust",
      blocks: [
        {
          type: "ol",
          items: [
            "**Submitted, Complete oder Active:** Notier das Datum. Frag noch nicht nach.",
            `**Nach etwa zwei Wochen unverändert:** Schick dem Recruiter eine kurze Nachfrage. Nimm eine dieser [Vorlagen für die Nachfass-E-Mail](${blogPath("follow-up-email-after-applying")}).`,
            "**Ein Statuswechsel nach einem Vorstellungsgespräch:** Hat niemand geschrieben, frag die Person, die dein Gespräch vereinbart hat, nach dem Stand.",
            "**Inactive, Not selected oder Rejected:** Mach weiter. Hattest du ein Gespräch, ist eine höfliche Bitte um Feedback in einer Zeile in Ordnung.",
            "**Nach einem Monat keine Änderung und keine Antwort auf deine Nachfrage:** Betrachte die Bewerbung als abgeschlossen und steck deine Zeit in neuere Anzeigen.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Halte jeden Status an einem Ort fest",
      blocks: [
        {
          type: "p",
          text:
            "Jeder Arbeitgeber ist ein eigenes Konto, auch auf demselben System, also verteilen sich die Status auf ein Dutzend Logins. Führe eine Liste mit Unternehmen, Link zur Stelle, System, Bewerbungsdatum und letztem Status. Eine [Vorlage für Google Sheets](" +
            blogPath("job-application-tracker-google-sheets") +
            ") reicht völlig.",
        },
        {
          type: "p",
          text: `Ottos [Bewerbungs-Tracker](${SEO_PATHS.applicationTracker}) speichert mit einem kostenlosen Konto ${TRACKER_LIMITS.free} Bewerbung mit Erinnerung zum Nachfassen. ${PLANS.pro.name} verfolgt bis zu ${TRACKER_LIMITS.pro.toLocaleString("de")} und aktualisiert jede aus deinen Bewerbungs-E-Mails, sodass eine Absage-E-Mail den Status für dich ändert.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Was bedeutet „Under Consideration“ bei iCIMS?",
      answer:
        "Es ist ein Label, das der Arbeitgeber für einen seiner Schritte gewählt hat. Es heißt, dass deine Bewerbung noch offen ist, bestätigt aber nicht, dass ein Mensch sie gelesen hat. Hat es sich nach etwa zwei Wochen nicht geändert, frag beim Recruiter nach.",
    },
    {
      question: "Heißt „Submission status: Completed“ in Taleo, dass ich abgelehnt wurde?",
      answer:
        "Nein. Oracles Dokumentation definiert eine abgeschlossene Bewerbung als eine, die du ausgefüllt und mit Submit abgeschickt hast. Über eine Prüfung oder Entscheidung sagt das nichts.",
    },
    {
      question: "Kann Greenhouse mir meinen Bewerbungsstatus sagen?",
      answer:
        "Nein. Greenhouse sagt, es verarbeite Bewerbungen für Arbeitgeber und gebe den Status keiner Bewerbung weiter, also wende dich an das Unternehmen. Hast du dich über eine Greenhouse-Jobseite beworben, zeigt MyGreenhouse, ob jede Bewerbung aktiv oder inaktiv ist.",
    },
    {
      question: "Warum hat sich mein Status ohne E-Mail geändert?",
      answer:
        "Viele Systeme ändern den Status, bevor oder statt dass sie eine E-Mail schicken. Greenhouse etwa benachrichtigt Bewerber nicht, wenn eine Bewerbung inaktiv wird. Lies die Änderung als Hinweis und warte, bis ein Mensch sie bestätigt.",
    },
    {
      question: "Kann ich sehen, ob ein Recruiter meine Bewerbung geöffnet hat?",
      answer:
        "Nicht in den Systemen hier. Keine ihrer öffentlichen Dokumentationen beschreibt, dass Bewerbern angezeigt wird, wann ein Recruiter eine Bewerbung ansieht.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: ["workday-application-status", "follow-up-email-after-applying", "how-to-get-past-ats"],
};

export default article;
