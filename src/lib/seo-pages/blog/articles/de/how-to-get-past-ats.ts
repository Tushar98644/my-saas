import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_FILTERING =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const SAP_PARSING = "https://userapps.support.sap.com/sap/support/knowledge/en/2081576";
const SAP_DISQUALIFIER = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const HIRATION_MYTH = "https://www.hiration.com/blog/ats-auto-reject-resume-myth/";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const WORKDAY_HIREDSCORE =
  "https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html";
const ASHBY_AI_REVIEW = "https://docs.ashbyhq.com/ai-assisted-application-review";
const WORKABLE_AGENT =
  "https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent";

const article: BlogArticle = {
  slug: "how-to-get-past-ats",
  title: "Durchs ATS kommen: Was die Hersteller selbst sagen",
  crumb: "Durchs ATS kommen",
  description:
    "Wie deine Bewerbung durchs ATS kommt, laut den Herstellern: was Greenhouse, Workday und Taleo filtern, was ein Mythos ist und was du in der Hand hast.",
  topic: "ATS",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Ein Bewerbermanagementsystem (ATS) speichert, durchsucht und sortiert Bewerbungen vor allem; die meisten Entscheidungen treffen immer noch Menschen. Die automatischen Absagen, die es gibt, kommen hauptsächlich von Antworten im Formular. Damit du durchkommst, gib ihm eine Datei, die es lesen kann, die genauen Wörter für Fähigkeiten, die du wirklich hast, und ehrliche Antworten im Formular.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Sieh zuerst, was die Software liest",
    intro:
      "Lade deinen Lebenslauf in den kostenlosen Lebenslauf-Check und sieh, welchen Text Bewerbersoftware daraus holt und welche Dateiprüfungen er besteht. Ohne Konto.",
  },
  sections: [
    {
      id: "what-an-ats-does",
      title: "Was ein ATS wirklich macht",
      blocks: [
        {
          type: "p",
          text: "Ein ATS ist die Bewerberdatenbank des Arbeitgebers. Liest man die Hilfeseiten der Hersteller, erledigt es vier Aufgaben:",
        },
        {
          type: "ol",
          items: [
            "**Speichern:** Es kopiert Text aus deinem Lebenslauf in Felder und bewahrt die Datei auf.",
            "**Das Formular:** die Fragen der Bewerbung, auch solche, die manche Antworten automatisch ablehnen können.",
            "**Suchen:** Recruiter filtern Bewerbungen nach Stichwörtern, Ort und Antworten.",
            "**Sortieren:** Manche Systeme ordnen oder bewerten Bewerbungen nach der Stelle, oft mit KI, die der Arbeitgeber einschaltet.",
          ],
        },
        {
          type: "p",
          text: "Nur die zweite Aufgabe, das Formular, sagt regelmäßig Nein, ohne dass ein Mensch beteiligt ist. Der Rest entscheidet, wer zuerst gelesen wird und wer in einer Suche auftaucht.",
        },
      ],
    },
    {
      id: "myth-vs-fact",
      title: "Mythos und Fakt, laut den Herstellern",
      blocks: [
        {
          type: "table",
          caption: "Verbreitete Behauptungen über ATS, geprüft an der Dokumentation der Hersteller",
          head: ["Mythos", "Was die Dokumentation sagt", "Quelle"],
          rows: [
            [
              "Das ATS liest deinen Lebenslauf und sortiert die meisten aus",
              "Die KI von Greenhouse ordnet Bewerbungen von Strong match bis Limited match ein und lässt laut Greenhouse niemanden von sich aus weiter oder lehnt ab.",
              `[Greenhouse](${GREENHOUSE_MATCHING})`,
            ],
            [
              "Automatisch abgelehnt wird nie",
              "Arbeitgeber können das Formular so einstellen, dass manche Antworten auf Ja/Nein- und Auswahlfragen automatisch abgelehnt werden.",
              `[Greenhouse](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              "Ähnliche Wörter zählen auch",
              "Im Stichwortfilter von Greenhouse zählt ein Wort nur, wenn es genau dem Suchwort des Recruiters entspricht. Taleo sucht nach exakten Wörtern, außer der Recruiter schaltet Related Terms ein.",
              `[Greenhouse](${GREENHOUSE_FILTERING}), [Oracle](${TALEO_SEARCH})`,
            ],
            [
              "PDFs sind nicht lesbar",
              "Die Stichwortsuche von Taleo liest PDF-, Word-, RTF-, Text- und HTML-Dateien. Probleme machen Scans und Bilder, nicht PDFs an sich.",
              `[Oracle](${TALEO_SEARCH}), [SAP](${SAP_PARSING})`,
            ],
            [
              "Heute geht jedes Layout",
              "Greenhouse sagt, Spalten, Tabellen und Kontaktdaten in Kopfzeile, Fußzeile oder Textfeld bringen seinen Lebenslauf-Leser aus dem Tritt.",
              `[Greenhouse](${GREENHOUSE_PARSE})`,
            ],
            [
              "Ein Abschnitt mit Kenntnissen reicht",
              "Der Lebenslauf-Leser von Workday füllt das Feld Skills nie aus deinem Lebenslauf aus.",
              `[Workday](${WORKDAY_PARSING})`,
            ],
          ],
        },
        {
          type: "note",
          text: `**Zur berühmten Absage-Statistik.** Oft liest man, die meisten Lebensläufe würden von Software abgelehnt, bevor ein Mensch sie sieht. Hiration hat diese Zahl zu einer Untersuchung zurückverfolgt, die nirgends veröffentlicht wurde, von einer Firma für Bewerbungsschreiben, die es nicht mehr gibt, irgendwann um 2012 ([Hiration](${HIRATION_MYTH})). Auch wir haben keine Dokumentation eines Herstellers gefunden, die sie stützt.`,
        },
      ],
    },
    {
      id: "where-rejection-is-automatic",
      title: "Wo automatische Absagen echt sind: im Formular",
      blocks: [
        {
          type: "p",
          text:
            `K.-o.-Fragen dokumentiert fast jeder Hersteller. Eine falsche Antwort auf eine Ausschlussfrage lehnt dich in SAP SuccessFactors ab, und Arbeitgeber können für bewertete Fragen eine Mindestpunktzahl festlegen ([SAP](${SAP_DISQUALIFIER})). Workables K.-o.-Antworten schließen dich aus, ohne es dir zu sagen ([Workable](${WORKABLE_KNOCKOUT})). Ashby kann eine Bewerbung im Moment des Absendens anhand ihrer Antworten ablehnen ([Ashby](${ASHBY_AUTO_REJECT})). Mehr in [Absage Minuten nach der Bewerbung](` +
            blogPath("instant-rejection-knockout-questions") +
            ").",
        },
        {
          type: "ul",
          items: [
            "Lies jede Ja/Nein-Frage zweimal. „Benötigen Sie jetzt oder künftig ein Arbeitsvisum?“ ist nicht dasselbe wie „Dürfen Sie in diesem Land arbeiten?“",
            "Antworte ehrlich. Ein falsches „Ja“, um an einer K.-o.-Frage vorbeizukommen, kann später auffliegen, beim Angebot oder bei einer Überprüfung, und das ist schlimmer.",
            "Antworte bei Stellen desselben Unternehmens einheitlich. Viele Systeme führen pro Person ein Bewerberprofil je Arbeitgeber.",
          ],
        },
      ],
    },
    {
      id: "search",
      title: "Die Suche: Die genauen Wörter zählen",
      blocks: [
        {
          type: "p",
          text: "Filtert ein Recruiter einen Stapel Bewerbungen nach Stichwort, sucht das System nach dem Wort, das er eingegeben hat. Steht in der Anzeige „Salesforce“ und in deinem Lebenslauf „CRM“, tauchst du womöglich nicht auf. Nimm für Fähigkeiten, die du wirklich hast, die Wörter der Anzeige, gleich geschrieben, und nenne Kurz- und Langform, wo es natürlich passt („Suchmaschinenoptimierung (SEO)“). Ist die Anzeige auf Englisch, nimm die englischen Begriffe.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge die Stellenanzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein und sieh, welche Fähigkeiten die Anzeige nennt und welche dein Lebenslauf zeigt.",
        },
      ],
    },
    {
      id: "sorting-and-ai",
      title: "Sortieren und KI-Noten: eine Zeile pro Muss-Anforderung",
      blocks: [
        {
          type: "p",
          text: "Neuere KI-Funktionen prüfen dich Punkt für Punkt gegen die Anforderungen der Stelle, und meist muss der Arbeitgeber sie einschalten:",
        },
        {
          type: "ul",
          items: [
            `Wo ein Arbeitgeber die neuere Bewertung von Workday HiredScore aktiviert, prüft sie jede genannte Qualifikation an deinem Lebenslauf; wer jede Grundanforderung erfüllt, bekommt ein A oder B ([Workday](${WORKDAY_HIREDSCORE})).`,
            `Das AI Review von Ashby markiert jedes Kriterium des Teams als erfüllt, nicht erfüllt oder offen, und Recruiter können nach dem Anteil erfüllter Kriterien sortieren ([Ashby](${ASHBY_AI_REVIEW})).`,
            `Der Workable Agent bewertet dich nach den Anforderungen des Teams, und Muss-Anforderungen zählen doppelt ([Workable](${WORKABLE_AGENT})).`,
          ],
        },
        {
          type: "p",
          text: `Die Lehre ist überall dieselbe: Erfüllst du eine Anforderung, gib ihr eine Zeile im Lebenslauf, die sie belegt. Mehr in [Lebenslauf für KI-Screening](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "what-you-control",
      title: "Was du in der Hand hast",
      blocks: [
        {
          type: "ol",
          items: [
            `**Eine Datei, die Software lesen kann.** Eine Spalte, Kontaktdaten im Haupttext, echter Text statt Bilder. Prüf sie mit dem kostenlosen [Lebenslauf-Check](${SEO_PATHS.resumeChecker}) und lies [Kann ein ATS dein PDF lesen?](${blogPath("can-ats-read-pdf")}).`,
            "**Die genauen Wörter** der Anzeige für Fähigkeiten, die du wirklich hast.",
            "**Eine Zeile für jede Muss-Anforderung**, mit dem, was du getan hast und was dabei herauskam.",
            "**Ehrliche, sorgfältige Antworten im Formular**, denn dort passieren die meisten automatischen Absagen.",
          ],
        },
        {
          type: "p",
          text: `Jedes System funktioniert ein wenig anders. Unsere [Übersicht der Bewerbersysteme](${SEO_PATHS.ats}) sammelt, was jeder Hersteller dokumentiert, etwa zu [Greenhouse](${atsPath("greenhouse")}), [Workday](${atsPath("workday")}) und [Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "ats-score-tools",
      title: "Was Tools für einen „ATS-Score“ messen, und was nicht",
      blocks: [
        {
          type: "p",
          text: "Viele Lebenslauf-Seiten verkaufen einen „ATS-Score“. Keiner der Hersteller oben veröffentlicht einen Wert, den du selbst prüfen könntest, also messen diese Tools ihre eigene Vorstellung von Passung: meist, wie viele Wörter der Anzeige in deinem Lebenslauf vorkommen, dazu ein paar Formatprüfungen. Das kann dir helfen, eine fehlende Fähigkeit zu entdecken. Es kann dir nicht sagen, wie ein bestimmter Arbeitgeber sein System eingerichtet hat, welche KI-Funktionen er eingeschaltet hat oder wonach ein Recruiter suchen wird.",
        },
        {
          type: "p",
          text: `Nimm jeden Score als To-do-Liste, nicht als Bestehensgrenze. Wie ein verbreitetes Score-Tool im Vergleich zu Otto abschneidet, zeigt [unser Vergleich mit Jobscan](${comparePath("jobscan")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Lehnt ein ATS Lebensläufe automatisch ab?",
      answer:
        "Wegen des Lebenslaufs allein selten. Die dokumentierten automatischen Absagen kommen von Antworten im Formular, etwa K.-o.-Fragen zur Arbeitserlaubnis oder zu einer vorausgesetzten Zulassung. Der Lebenslauf wird vor allem gespeichert, durchsucht und, wo der Arbeitgeber es einschaltet, für einen Recruiter bewertet.",
    },
    {
      question: "Stimmt es, dass die meisten Lebensläufe nie bei einem Menschen ankommen?",
      answer:
        "Wir haben keine Quelle dafür gefunden. Die verbreitete Statistik geht auf eine unveröffentlichte Behauptung einer Firma zurück, die es nicht mehr gibt, und die Dokumentation der Hersteller beschreibt Recruiter, die Bewerbungen durchsuchen und sortieren, keine Software, die sie löscht.",
    },
    {
      question: "Soll ich die Stellenbeschreibung in meinen Lebenslauf kopieren?",
      answer:
        "Nein. Nimm die genauen Wörter der Anzeige für Fähigkeiten und Tools, die du wirklich hast, in Zeilen, die zeigen, wie du sie eingesetzt hast. Die Beschreibung einzufügen oder in weißer Schrift zu verstecken, beweist dem Menschen, der deinen Lebenslauf liest, gar nichts.",
    },
    {
      question: "Ist ein PDF oder eine Word-Datei besser für ein ATS?",
      answer:
        "In den meisten Systemen geht beides, wenn es echten Text enthält. Die Suche von Taleo liest beide. Meide gescannte PDFs und Dateien aus Bildern, die laut SAP nicht richtig gelesen werden.",
    },
    {
      question: "Kann ein ATS einen zweispaltigen Lebenslauf lesen?",
      answer:
        "Oft schlecht. Greenhouse nennt Spalten und Tabellen unter den Dingen, die seinen Lebenslauf-Leser aus dem Tritt bringen. Eine Spalte ist die sicherere Wahl.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: ["instant-rejection-knockout-questions", "can-ats-read-pdf", "resume-for-ai-screening"],
};

export default article;
