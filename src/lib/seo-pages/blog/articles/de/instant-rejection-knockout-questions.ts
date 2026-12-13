import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { atsPath, blogPath } from "../../../paths";

const HR_DIVE =
  "https://www.hrdive.com/news/near-instant-rejections-may-have-changed-job-search-behavior/875085/";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const WORKDAY_RULES =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ICIMS_KNOCKOUT = "https://www.icims.com/blog/recruiting-process-automation/";
const TALEO_DISQUALIFY =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-prescreeningsectioninrequisition.html";
const SAP_DISQUALIFY = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const SMARTRECRUITERS_KNOCKOUT =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/creating-rejection-screening-questions_ed2425b9-fd44-4e3d-ab8b-e96adca1c225";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const BAMBOOHR_DISQUALIFY = "https://help.bamboohr.com/s/article/587638";
const RECRUITEE_KNOCKOUT = "https://support.recruitee.com/articles/6108676";

const article: BlogArticle = {
  slug: "instant-rejection-knockout-questions",
  title: "Absage nach Minuten? Meist sind es K.-o.-Fragen",
  crumb: "Sofortige Absagen",
  description:
    "Absage Minuten nach der Bewerbung? Meist steckt eine K.-o.-Frage im Formular dahinter. So geht jedes Bewerbersystem damit um, und das prüfst du zuerst.",
  topic: "Bewerbung",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Eine Absage, die zehn Minuten nach der Bewerbung eintrifft, fühlt sich an, als hätte ein Roboter deinen Lebenslauf gelesen und weggeworfen. Meist ist es einfacher: Eine deiner Antworten im Bewerbungsformular hat eine Regel getroffen, die der Arbeitgeber vorher festgelegt hat.",
  top: {
    kind: "checklist",
    title: "Bevor du auf Bewerben klickst",
    intro:
      "Das sind die Fragen, die am häufigsten so eingestellt sind, dass sie automatisch ablehnen. Gleiche jede mit der Stellenanzeige ab, bevor du das Formular beginnst.",
    items: [
      "Arbeitserlaubnis: Darfst du im Land der Stelle arbeiten, und brauchst du jetzt oder später ein Visum?",
      "Ort: Kannst du dort arbeiten, wo die Stelle ist, umziehen oder an den verlangten Tagen ins Büro kommen?",
      "Jahre: Hast du die als Voraussetzung genannte Berufserfahrung in der genannten Fähigkeit?",
      "Zulassung oder Zertifikat: Braucht die Stelle eine, die du jetzt schon hast, in diesem Land?",
      "Abschluss: Ist ein Abschluss Voraussetzung, oder steht da „oder vergleichbare Erfahrung“?",
      "Arbeitszeiten: Kannst du die beschriebenen Schichten, Wochenenden, Bereitschaften oder Reisen übernehmen?",
      "Eintrittstermin: Kannst du anfangen, wenn sie dich brauchen, auch mit deiner Kündigungsfrist?",
      "Gehalt: Fragt das Formular nach deiner Gehaltsvorstellung, passt die genannte Spanne für dich?",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "Die kurze Antwort: Meist sind es deine Antworten im Formular",
      blocks: [
        {
          type: "p",
          text: "Die meisten Bewerbermanagementsysteme (ATS) lassen Arbeitgeber manche Fragen im Formular als **K.-o.-Fragen** markieren (auch Ausschluss- oder Screening-Fragen genannt). Wählst du die markierte Antwort, lehnt dich das System im Moment des Absendens ab. Niemand liest vorher deinen Lebenslauf.",
        },
        {
          type: "p",
          text: `Das passiert oft. In einer Umfrage von JobAssist unter fast 7.000 Erwachsenen in den USA, Großbritannien, Kanada und Australien, über die [HR Dive im November 2026 berichtete](${HR_DIVE}), sagte fast die Hälfte derer, die sich im vergangenen Jahr beworben hatten, sie seien innerhalb von zehn Minuten nach der Bewerbung abgelehnt worden.`,
        },
      ],
    },
    {
      id: "what-they-look-like",
      title: "Wie K.-o.-Fragen aussehen",
      blocks: [
        {
          type: "p",
          text: "Fast immer sind es Ja/Nein- oder Auswahlfragen, weil Software die leicht prüfen kann. Hier typische (erfundene Beispiele, so formuliert wie in echten Formularen):",
        },
        {
          type: "ul",
          items: [
            "„Besitzen Sie eine gültige Arbeitserlaubnis für Deutschland?“",
            "„Benötigen Sie jetzt oder künftig ein Visum für eine Beschäftigung?“",
            "„Haben Sie mindestens 3 Jahre Erfahrung in der Salesforce-Administration?“",
            "„Können Sie drei Tage pro Woche in unserem Büro in München arbeiten?“",
            "„Verfügen Sie über die Erlaubnis zum Führen der Berufsbezeichnung Pflegefachfrau oder Pflegefachmann?“",
            "„Sind Sie bereit, am Wochenende zu arbeiten?“",
            "„Was ist Ihr höchster Bildungsabschluss?“",
          ],
        },
        {
          type: "p",
          text: "Ein Freitextfeld („Warum interessieren Sie sich für die Stelle?“) ist selten eine K.-o.-Frage, weil es keine einzelne Antwort gibt, mit der man abgleichen könnte. Das liest ein Mensch, wenn überhaupt.",
        },
      ],
    },
    {
      id: "by-system",
      title: "K.-o.-Regeln in jedem Bewerbersystem",
      blocks: [
        {
          type: "p",
          text: "Das sagen die Hersteller der verbreiteten Systeme auf ihren eigenen Hilfeseiten. Jeder Arbeitgeber entscheidet selbst, ob er diese Regeln einschaltet, lies das also als das Mögliche, nicht als das, was jede Firma tut.",
        },
        {
          type: "table",
          caption:
            "Automatische Absage nach Antworten im Formular, laut Dokumentation der Hersteller",
          head: ["System", "Was die Dokumentation sagt", "Quelle"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "Arbeitgeber können bei manchen Antworten auf Ja/Nein- und Auswahlfragen automatisch ablehnen.",
              `[Greenhouse-Hilfe](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "Arbeitgeber können Regeln festlegen, die Bewerber automatisch ablehnen, etwa alle, die im Land der Stelle nicht arbeiten dürfen.",
              `[Workday-Dokumentation](${WORKDAY_RULES})`,
            ],
            [
              `[Ashby](${atsPath("ashby")})`,
              "Regeln können eine Bewerbung beim Absenden anhand der Formularantworten ablehnen, und die E-Mail kann tagelang zurückgehalten werden.",
              `[Ashby-Dokumentation](${ASHBY_AUTO_REJECT})`,
            ],
            [
              `[iCIMS](${atsPath("icims")})`,
              "Arbeitgeber können K.-o.-Fragen einbauen, die Bewerber schon beim Absenden aussortieren.",
              `[iCIMS](${ICIMS_KNOCKOUT})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "Ausschlussfragen müssen beantwortet werden, und die Antworten können dich automatisch ausschließen.",
              `[Oracle-Dokumentation](${TALEO_DISQUALIFY})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Eine falsche Antwort auf eine Ausschlussfrage lehnt dich automatisch ab, und bewertete Fragen können eine Mindestpunktzahl haben.",
              `[SAP-Hinweis](${SAP_DISQUALIFY})`,
            ],
            [
              `[SmartRecruiters](${atsPath("smartrecruiters")})`,
              "Jede Ja/Nein- oder Auswahlfrage kann eine K.-o.-Frage sein. Standardmäßig geht die Absage eine Stunde später raus.",
              `[SAP Learning](${SMARTRECRUITERS_KNOCKOUT})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "K.-o.-Fragen sind nur Ja/Nein-Fragen. Die K.-o.-Antwort schließt dich aus, und du erfährst es nicht.",
              `[Workable-Hilfe](${WORKABLE_KNOCKOUT})`,
            ],
            [
              `[BambooHR](${atsPath("bamboohr")})`,
              "Eine Ja/Nein-Frage kann so eingestellt werden, dass sie dich automatisch ausschließt.",
              `[BambooHR-Hilfe](${BAMBOOHR_DISQUALIFY})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "K.-o.-Fragen schließen die falsche Antwort automatisch aus und können auch gleich die Absage-E-Mail schicken.",
              `[Recruitee-Hilfe](${RECRUITEE_KNOCKOUT})`,
            ],
          ],
        },
        {
          type: "note",
          text: "Achte auf das Timing. Manche Systeme schicken das Nein innerhalb von Minuten, manche warten eine Stunde, Ashby kann es tagelang zurückhalten, und Workable sagt es dir womöglich gar nicht. Auch eine späte Absage kann eine automatische sein.",
        },
      ],
    },
    {
      id: "other-reasons",
      title: "Andere Gründe für ein schnelles Nein",
      blocks: [
        {
          type: "ul",
          items: [
            "**Die Stelle war schon besetzt** oder auf Eis gelegt, und die Anzeige blieb online. Manche Teams schließen alle übrigen Bewerbungen auf einmal.",
            "**Du hast dich schon einmal auf dieselbe Stelle beworben.** Manche Systeme markieren eine doppelte Bewerbung, und der Recruiter schließt womöglich die neue.",
            "**Dein Wohnort passte nicht.** Eine Adresse außerhalb des Einzugsgebiets kann ein Recruiter in Sekunden aussortieren, auch ohne Regel.",
            "**Ein Recruiter war schnell.** Wer einen Stapel abarbeitet, erkennt eine klare Fehlbesetzung in Sekunden.",
          ],
        },
      ],
    },
    {
      id: "not-a-robot",
      title: "Was vermutlich nicht passiert",
      blocks: [
        {
          type: "p",
          text: "Die verbreitete Geschichte lautet, Software bewerte jeden Lebenslauf und werfe die meisten weg, bevor ein Mensch sie sieht. Das beschreibt die Dokumentation der Hersteller nicht. Die KI-Funktionen, die sie dokumentieren, ordnen, kennzeichnen oder sortieren Bewerbungen für einen Recruiter; die automatischen Absagen, die sie dokumentieren, kommen von Regeln für Antworten im Formular.",
        },
        {
          type: "p",
          text: `Greenhouse etwa sagt, sein Talent Matching kennzeichne jede Bewerbung von Strong match bis Limited match und lasse niemanden von sich aus weiter oder lehne ab ([Greenhouse-Hilfe](${GREENHOUSE_MATCHING})). Dein Lebenslauf zählt trotzdem viel, denn er entscheidet, wer zuerst gelesen wird. Er ist nur selten der Grund für eine Absage, die nach Minuten kommt.`,
        },
      ],
    },
    {
      id: "answer-truthfully",
      title: "Antworte ehrlich, und jedes Mal gleich",
      blocks: [
        {
          type: "p",
          text: "Es ist verlockend, „Ja“ anzuklicken, um durch die Schranke zu kommen. Lass es. Deine Antworten bleiben bei diesem Arbeitgeber gespeichert, Recruiter lesen sie, wenn sie deine Bewerbung öffnen, und beim Angebot werden sie erneut geprüft. Eine falsche Antwort zur Arbeitserlaubnis oder zu einer Zulassung kann ein Angebot kippen, nachdem du deinen aktuellen Job schon gekündigt hast.",
        },
        {
          type: "p",
          text: "Auch Einheitlichkeit zählt. Bewirbst du dich auf mehrere Stellen bei einer Firma, sieht der Recruiter womöglich alle nebeneinander. Schreib deine Standardantworten einmal auf (Arbeitserlaubnis, Kündigungsfrist, Gehaltsvorstellung, Umzugsbereitschaft) und nutze sie immer wieder.",
        },
        {
          type: "p",
          text: `Otto für Chrome kann das für dich übernehmen. Mit ${PLANS.pro.name} füllt Fill with Otto Formulare von Greenhouse, Lever, Ashby und Workday mit deinem Lebenslauf und deinen gespeicherten Antworten aus, überlässt dir die Fragen zu freiwilligen Angaben und Einwilligungen und klickt nie auf Absenden ([Pläne ansehen](/pricing)).`,
        },
      ],
    },
    {
      id: "check-the-must-haves",
      title: "Prüf die Muss-Anforderungen, bevor du das Formular ausfüllst",
      blocks: [
        {
          type: "p",
          text: "Lies die Stellenanzeige wie ein Recruiter: Such die Zeilen mit Voraussetzung, zwingend, mindestens oder unbedingt und gleiche jede mit deiner echten Lage ab. Ist eine davon ein klares Nein (eine Zulassung, die du nicht hast, ein Land, in dem du nicht arbeiten darfst), wird dich das Formular wahrscheinlich ablehnen, und deine Zeit ist bei der nächsten Stelle besser aufgehoben.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge die Anzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein. Er listet die Fähigkeiten, die die Anzeige nennt, und welche dein Lebenslauf zeigt, damit du eine fehlende Muss-Anforderung erkennst, bevor du das Formular beginnst.",
        },
        {
          type: "p",
          text: `Fehlen dir Jahre an Berufserfahrung, lies [Einstiegsjob will Berufserfahrung](${blogPath("entry-level-jobs-requiring-experience")}), um zu sehen, wie fest diese Zahl meist ist.`,
        },
      ],
    },
    {
      id: "rejected-anyway",
      title: "Trotzdem abgelehnt? So geht es weiter",
      blocks: [
        {
          type: "ol",
          items: [
            "**Prüf deine Antworten.** Die meisten Systeme zeigen eine Kopie deiner Bewerbung. Hast du versehentlich die falsche Antwort gewählt (ein „Nein“ zur Arbeitserlaubnis statt „Ja“), schreib dem Recruiter einmal, erkläre es und frag, ob deine Bewerbung noch einmal geprüft werden kann.",
            "**Bewirb dich nicht mit anderen Antworten neu.** Der Recruiter sieht oft beide Bewerbungen, und eine geänderte Antwort wirkt schlechter als das ursprüngliche Nein.",
            "**Such nach anderen Stellen bei derselben Firma.** Eine K.-o.-Frage bei einer Stelle sperrt die anderen nicht, außer der Grund (etwa die Arbeitserlaubnis) gilt für alle.",
            "**Notier den Grund.** Wirft dich dieselbe Frage immer wieder raus, pass deine Suche an: andere Orte, Remote-Stellen oder Jobs ohne diese Zulassung.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Warum kam die Absage wenige Minuten nach meiner Bewerbung?",
      answer:
        "Meist hat eine deiner Antworten im Formular eine K.-o.-Regel des Arbeitgebers getroffen, etwa zu Arbeitserlaubnis, Ort oder Berufserfahrung. Seltener war die Stelle schon besetzt oder ein Recruiter hat dich schnell aussortiert.",
    },
    {
      question: "Ist eine sofortige Absage-E-Mail automatisch?",
      answer:
        "Meist ja. Systeme wie Greenhouse, SmartRecruiters und Recruitee können die Absage automatisch schicken, wenn eine Antwort eine K.-o.-Regel trifft. Manche schicken sie sofort, manche warten eine Stunde, manche halten sie tagelang zurück.",
    },
    {
      question: "Kann ich mich nach einer K.-o.-Absage neu bewerben?",
      answer:
        "Auf andere Stellen bei derselben Firma ja. Dich mit anderen Antworten erneut auf dieselbe Stelle zu bewerben, ist keine gute Idee: Der Recruiter sieht womöglich beide, und die Antworten bleiben gespeichert.",
    },
    {
      question: "Lehnt KI Lebensläufe automatisch ab?",
      answer:
        "Nicht so, wie viele befürchten. Die KI-Funktionen, die die großen Systeme dokumentieren, ordnen oder kennzeichnen Bewerbungen für einen Recruiter. Die automatischen Absagen, die sie dokumentieren, kommen von Regeln für Antworten im Formular.",
    },
    {
      question: "Soll ich „Ja“ antworten, um an einer K.-o.-Frage vorbeizukommen?",
      answer:
        "Nein. Antworten werden später erneut geprüft, und eine falsche Antwort zu Arbeitserlaubnis, Zulassung oder Abschluss kann dich das Angebot kosten, nachdem du es schon angenommen hast.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "entry-level-jobs-requiring-experience",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
