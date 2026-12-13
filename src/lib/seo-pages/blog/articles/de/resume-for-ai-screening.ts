import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const WORKDAY_HIREDSCORE =
  "https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html";
const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const ASHBY_REVIEW = "https://docs.ashbyhq.com/ai-assisted-application-review";
const WORKABLE_AGENT =
  "https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent";
const SAP_AI =
  "https://learning.sap.com/courses/sap-successfactors-recruiting-recruiter-experience-academy/using-ai-in-sap-successfactors-recruiting_fe692003-a8d0-4160-81fa-687a6a82b3a8";
const TEAMTAILOR_COPILOT =
  "https://support.teamtailor.com/en/articles/10209597-co-pilot-candidate-screening";
const GREENHOUSE_FILTERING =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const TALEO_KEYWORDS =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const WORKDAY_SKILLS =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const SMARTRECRUITERS_WINSTON =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/introducing-winston-match_f55ee6b8-e404-4ef4-87fa-056cab22f2ef";
const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";

const article: BlogArticle = {
  slug: "resume-for-ai-screening",
  title: "Lebenslauf für KI-Screening schreiben (2026)",
  crumb: "Lebenslauf für KI-Screening",
  description:
    "Was KI-Screening in Workday, Greenhouse, Ashby und Co. laut Herstellern wirklich prüft und wie du einen Lebenslauf schreibst, der jede Anforderung belegt.",
  topic: "Lebenslauf",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "KI-Screening in echter Recruiting-Software macht vor allem eines: Es prüft deinen Lebenslauf Anforderung für Anforderung gegen die Stelle und zeigt dem Recruiter das Ergebnis. Gut schneidet also der Lebenslauf ab, der für jedes Muss-Kriterium eine klare, wahre Zeile hat, in den Worten der Stellenanzeige.",
  top: {
    kind: "template",
    title: "Die Muss-Kriterien-Karte",
    intro:
      "Füll so einen Block für jedes Muss-Kriterium der Stellenanzeige aus, meist drei bis sechs. Jede Anforderung ohne Belegzeile ist eine Lücke, die du schließt oder ehrlich benennst.",
    parts: [
      {
        label: "Anforderung",
        hint: "Wörtlich aus der Anzeige kopiert",
        text: "[die Anforderung genau so, wie die Anzeige sie formuliert, etwa „3+ Jahre Erfahrung mit SQL“ oder „Erfahrung in der Steuerung von Dienstleistern“]",
      },
      {
        label: "Belegzeile",
        hint: "Die Zeile im Lebenslauf, die es zeigt",
        text: "[Verb] [was du damit getan hast] [für wen oder in welchem Umfang], [das Ergebnis], mit [dem Wort der Anzeige für die Fähigkeit]",
      },
      {
        label: "Wo sie steht",
        hint: "Damit man sie schnell findet",
        text: "[Jobtitel, Firma und Zeitraum oder das Projekt, zu dem sie gehört]",
      },
      {
        label: "Lücke",
        hint: "Nur wenn es keine Belegzeile gibt",
        text: "[ein echtes Beispiel, das du weggelassen hast und ergänzen kannst, oder: noch nicht, also lernen oder diese Stelle auslassen]",
      },
    ],
  },
  sections: [
    {
      id: "what-ai-screening-means",
      title: "Was „KI-Screening“ in echten Produkten heißt",
      blocks: [
        {
          type: "p",
          text: "Artikel über KI-Screening bleiben oft vage. Die Hersteller der Software sind genauer. Das sagen ihre eigenen Dokumentationen darüber, was ihre KI tut:",
        },
        {
          type: "table",
          caption: "KI-Funktionen im Screening, laut Dokumentation der Hersteller",
          head: ["Produkt", "Was die KI tut", "Quelle"],
          rows: [
            [
              "Workday HiredScore",
              "Wenn der Arbeitgeber die neuere Bewertung aktiviert, prüft sie jede genannte Qualifikation gegen deinen Lebenslauf; wer alle Grundanforderungen erfüllt, bekommt ein A oder B.",
              `[Workday](${WORKDAY_HIREDSCORE})`,
            ],
            [
              "Greenhouse Talent Matching",
              "Ordnet jeder Bewerbung ein Label von Strong match bis Limited match zu. Laut Greenhouse lässt es niemanden von selbst weiterkommen oder lehnt ab.",
              `[Greenhouse](${GREENHOUSE_MATCHING})`,
            ],
            [
              "Ashby AI Review",
              "Markiert jedes Kriterium des Teams als erfüllt, nicht erfüllt oder offen; Recruiter können nach dem Anteil erfüllter Kriterien sortieren.",
              `[Ashby](${ASHBY_REVIEW})`,
            ],
            [
              "Workable Agent",
              "Bewertet dich nach den Anforderungen des Teams, wobei Muss-Kriterien doppelt zählen. Markiert eine Anforderung als Unknown, wenn dein Lebenslauf zu wenig dazu sagt.",
              `[Workable](${WORKABLE_AGENT})`,
            ],
            [
              "SAP SuccessFactors",
              "Liest Fähigkeiten aus deinem Lebenslauf und sortiert sie in genaue Treffer und fehlende Fähigkeiten.",
              `[SAP Learning](${SAP_AI})`,
            ],
            [
              "Teamtailor Co-pilot",
              "Prüft dich gegen Kriterien, die das Team festlegt: erfüllt, nicht erfüllt oder ein Strich, wenn es zu wenig Anhaltspunkte gibt.",
              `[Teamtailor](${TEAMTAILOR_COPILOT})`,
            ],
          ],
        },
        {
          type: "p",
          text: "Zwei Muster fallen auf. Erstens sind die meisten dieser Funktionen etwas, das der Arbeitgeber selbst einschaltet. Zwei Firmen mit demselben System können also unterschiedlich prüfen. Zweitens prüfen sie Anforderungen einzeln und markieren, was sie nicht finden, als fehlend oder unbekannt.",
        },
      ],
    },
    {
      id: "one-line-per-requirement",
      title: "Gib jedem Muss-Kriterium eine eigene Zeile",
      blocks: [
        {
          type: "p",
          text: "Wenn die KI „Erfahrung in der Steuerung von Dienstleistern“ als ein Kriterium prüft, sucht sie genau dafür einen Beleg. Ein Lebenslauf, der Dienstleister nur in einem langen Absatz über den Betrieb erwähnt, landet womöglich bei „unbekannt“. Nutze die Karte oben: eine Anforderung, eine Belegzeile.",
        },
        {
          type: "example",
          title: "Eine Anforderung, eine Zeile",
          context:
            "Erfunden: Eine Anzeige verlangt „Erfahrung in der Steuerung von Dienstleistern“",
          text: "6 Reinigungs- und Sicherheitsdienstleister an 3 Bürostandorten gesteuert, 2 Verträge neu verhandelt und das Facility-Budget um 40.000 Euro im Jahr gesenkt.",
          why: "Sie nutzt die Formulierung der Anzeige („Dienstleister gesteuert“), nennt den Umfang und endet mit einem Ergebnis. So kann ein Mensch oder eine KI sie in einem Durchgang der Anforderung zuordnen.",
        },
        {
          type: "p",
          text: `Ein schnelles Muster für solche Zeilen findest du in der [XYZ-Formel für den Lebenslauf](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "exact-words",
      title: "Die genauen Wörter zählen weiterhin",
      blocks: [
        {
          type: "p",
          text: `KI-Bewertungen stehen neben der einfachen Stichwortsuche, nicht an ihrer Stelle. Der Stichwortfilter von Greenhouse zählt ein Wort nur, wenn es genau dem Suchwort des Recruiters entspricht ([Greenhouse](${GREENHOUSE_FILTERING})), und Taleo sucht nach genauen Wörtern, außer der Recruiter schaltet Related Terms ein ([Oracle](${TALEO_KEYWORDS})).`,
        },
        {
          type: "p",
          text: "Schreib die Fähigkeit also so, wie die Anzeige sie schreibt. Steht dort „Google Analytics 4“ und bei dir „GA“, nimm mindestens einmal die Version der Anzeige. Das gilt auch für die Sprache: Ist die Anzeige auf Englisch, nenn die Fähigkeit auch auf Englisch.",
        },
      ],
    },
    {
      id: "skills-list-is-not-proof",
      title: "Eine Liste von Kenntnissen ist kein Beleg",
      blocks: [
        {
          type: "p",
          text: `Ein Block mit 30 Kenntnissen am Seitenende hilft der Stichwortsuche ein wenig und der KI-Bewertung kaum. Der Lebenslauf-Leser von Workday füllt das Feld Skills nie aus deinem Lebenslauf ([Workday](${WORKDAY_SKILLS})), und Winston von SmartRecruiters leitet Fähigkeiten aus deinen Jobtiteln ab ([SAP Learning](${SMARTRECRUITERS_WINSTON})).`,
        },
        {
          type: "p",
          text: "Behalte gern einen kurzen Abschnitt mit Kenntnissen, aber bring jede wichtige Fähigkeit in einer Zeile unter, die zeigt, wie du sie einsetzt. Auch deine Jobtitel zählen: War dein Titel ungewöhnlich, ergänze die übliche Bezeichnung in Klammern, etwa „Customer Hero (Kundenservice-Mitarbeiter)“.",
        },
      ],
    },
    {
      id: "no-stuffing",
      title: "Keine Stichwortlisten, kein weißer Text",
      blocks: [
        {
          type: "p",
          text: `Die Stellenbeschreibung in weißer Schrift verstecken oder ein Stichwort zehnmal wiederholen ist ein alter Trick, der nach hinten losgeht. Bewerbersoftware kopiert den Text aus deiner Datei, versteckt oder nicht. Der Recruiter liest deinen versteckten Block dann womöglich als normalen Text. Lade deine Datei in den kostenlosen [Lebenslauf-Check](${SEO_PATHS.resumeChecker}) und sieh genau, was die Software herausholt.`,
        },
        {
          type: "p",
          text: "Stichwortlisten fallen auch bei der KI-Prüfung durch, die du bestehen willst: Ein Kriterium wie „Erfahrung in der Steuerung von Dienstleistern“ verlangt einen Beleg, und eine wiederholte Formulierung ist keiner.",
        },
      ],
    },
    {
      id: "used-ai-to-write-it",
      title: "Merken Recruiter, dass du KI benutzt hast?",
      blocks: [
        {
          type: "p",
          text: `Dafür gibt es keinen verlässlichen Detektor, und keiner der Hersteller oben sagt, dass sein Screening danach sucht. Die echten Risiken sind einfacher: Zeilen, die wie die aller anderen klingen, und Aussagen, die du im Vorstellungsgespräch nicht erklären kannst. Wenn ein KI-Tool eine Zeile geschrieben hat, prüf, dass sie stimmt, dass du zwei Minuten darüber reden kannst und dass sie nach dir klingt. Prompts, die ehrlich bleiben, findest du unter [Lebenslauf mit ChatGPT anpassen](${blogPath("tailor-resume-with-chatgpt")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Füge deinen Lebenslauf in den kostenlosen KI-Check ein und sieh, welche Zeilen nach generischem KI-Text klingen und wie sie nach dir klingen.",
        },
      ],
    },
    {
      id: "layout",
      title: "Das Layout zählt weiterhin",
      blocks: [
        {
          type: "p",
          text: `Die KI kann nur bewerten, was die Software lesen konnte. Laut Greenhouse bringen Spalten, Tabellen und Kontaktdaten in Kopfzeile, Fußzeile oder Textfeld seinen Lebenslauf-Leser durcheinander ([Greenhouse](${GREENHOUSE_PARSE})), und Lever kann keine Bilder lesen ([Lever](${LEVER_PARSING})). Eine einspaltige Datei mit echtem Text ist die sichere Wahl. Mehr dazu in [Kann ein ATS PDF, Canva oder zweispaltige Lebensläufe lesen?](${blogPath("can-ats-read-pdf")}).`,
        },
        {
          type: "p",
          text: `Was jedes Bewerbermanagementsystem (ATS) selbst dokumentiert, steht in unserem [ATS-Ratgeber](${SEO_PATHS.ats}), zum Beispiel zu [Workday](${atsPath("workday")}) und [Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "check-it",
      title: "Gleich ihn vor der Bewerbung mit der Stelle ab",
      blocks: [
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge die Stellenanzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein. Er zeigt, welche Fähigkeiten die Anzeige nennt und welche dein Lebenslauf zeigt. Damit ist der Großteil deiner Muss-Kriterien-Karte schon ausgefüllt.",
        },
        {
          type: "p",
          text: `Lies danach, [wie du durch das ATS kommst](${blogPath("how-to-get-past-ats")}), für die Teile der Vorauswahl, die gar nichts mit KI zu tun haben, etwa K.-o.-Fragen im Formular.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Liest heute eine KI meinen Lebenslauf?",
      answer:
        "In vielen Systemen ja, meist aber nur, wenn der Arbeitgeber es einschaltet. Workday HiredScore, Greenhouse, Ashby, Workable, SAP und Teamtailor dokumentieren alle KI-Funktionen, die deinen Lebenslauf mit den Anforderungen der Stelle vergleichen und dem Recruiter das Ergebnis zeigen.",
    },
    {
      question: "Kann mich ein KI-Screening automatisch ablehnen?",
      answer:
        "Die Hersteller beschreiben KI meist als Bewertung oder Label für den Recruiter. Greenhouse sagt, dass sein Talent Matching niemanden von selbst weiterkommen lässt oder ablehnt. Automatische Absagen sind vor allem für Antworten im Formular dokumentiert, etwa bei K.-o.-Fragen.",
    },
    {
      question: "Welche Stichwörter brauche ich für ein KI-Screening?",
      answer:
        "Die aus der Stellenanzeige, für Fähigkeiten, die du wirklich hast, so geschrieben wie in der Anzeige. Bring jedes in einer Zeile unter, die zeigt, wie du es einsetzt, nicht nur in einer Liste von Kenntnissen.",
    },
    {
      question: "Brauche ich für jede Stelle einen anderen Lebenslauf?",
      answer:
        "Du brauchst eine andere Version der obersten Zeilen und der Formulierung deiner Muss-Kriterien. Dein Werdegang bleibt gleich; welche Zeilen vorne stehen und welche Wörter du nutzt, richtet sich nach der Anzeige.",
    },
    {
      question: "Darf ich ChatGPT für meinen Lebenslauf nutzen?",
      answer:
        "Ja, als Entwurf. Prüf, dass jede Zeile stimmt, dass du sie im Vorstellungsgespräch erklären kannst und dass sie nicht nach generischem KI-Text klingt. Eine Zeile, die du nicht belegen kannst, schadet mehr als eine schlichte.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "aiResumeCheck"],
  related: ["tailor-resume-with-chatgpt", "how-to-get-past-ats", "xyz-resume-formula"],
};

export default article;
