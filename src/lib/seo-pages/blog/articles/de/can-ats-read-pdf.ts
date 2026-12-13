import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const WORKABLE_FILES =
  "https://help.workable.com/hc/en-us/articles/115012238108-What-types-of-files-can-be-uploaded-on-the-application-form";
const SAP_PARSING = "https://userapps.support.sap.com/sap/support/knowledge/en/2081576";
const RECRUITEE_PARSING = "https://support.recruitee.com/articles/4752121";

const article: BlogArticle = {
  slug: "can-ats-read-pdf",
  title: "Kann ein ATS dein PDF lesen? Canva, Spalten, Test",
  crumb: "Liest das ATS deinen Lebenslauf?",
  description:
    "Liest Bewerbersoftware ein PDF, ein Canva-Design oder einen zweispaltigen Lebenslauf? Was Greenhouse, Workday, Lever und Co. sagen und wie du es testest.",
  topic: "Lebenslauf",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Ja, die großen Bewerbermanagementsysteme (ATS) lesen PDFs, solange der Text echter Text ist. Probleme macht das Layout: Bilder, Textfelder, Seitenleisten und manche Spalten. Hier steht, was die Hersteller der Systeme selbst sagen, und wie du deine eigene Datei in einer Minute testest.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Teste deine Datei in 60 Sekunden",
    intro:
      "Lade deinen Lebenslauf als PDF oder Word-Datei in den kostenlosen Lebenslauf-Check. Er zeigt den Text, den Bewerbersoftware aus deiner Datei holt, in Lesereihenfolge, und markiert Spalten, Textfelder und Kontaktdaten, die in der Kopfzeile stecken. Ohne Konto. Lieber ohne Upload? Öffne dein PDF, markiere alles, kopiere es und füge es in einen einfachen Texteditor ein: Was du dann siehst, ist ungefähr das, was ein Lesesystem bekommt.",
  },
  sections: [
    {
      id: "short-answer",
      title: "Die kurze Antwort",
      blocks: [
        {
          type: "ul",
          items: [
            "**PDF:** ja, wenn du den Text markieren kannst. Ein gescanntes PDF oder eines, das nur aus Bildern besteht, lässt sich nicht lesen.",
            "**Word (DOCX):** ja. Taleo und Workable nennen Word-Dateien in ihrer Dokumentation.",
            "**Canva:** oft, aber Seitenleisten, Textrahmen und Icons können die Lesereihenfolge durcheinanderbringen. Teste es.",
            "**Zwei Spalten:** manchmal. Greenhouse und Recruitee sagen beide, dass Spalten ihre Leser aus dem Tritt bringen.",
          ],
        },
        {
          type: "p",
          text: "Jeder Arbeitgeber richtet sein System anders ein, deshalb kann niemand versprechen, wie ein bestimmtes Unternehmen mit deiner Datei umgeht. Was du tun kannst: prüfen, ob deine Datei ihren Text sauber und in der richtigen Reihenfolge hergibt.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Was jedes System zu Dateien und Layout sagt",
      blocks: [
        {
          type: "p",
          text: "Jede Zeile stammt aus den Hilfeseiten oder der Dokumentation des jeweiligen Herstellers.",
        },
        {
          type: "table",
          caption: "Lebenslauf-Dateien und Layouts, nach System",
          head: ["System", "Was die Dokumentation sagt", "Quelle"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "Liest keine Lebensläufe über 2,5 MB. Spalten, Tabellen und Kontaktdaten in Kopfzeile, Fußzeile oder Textfeld bringen es aus dem Tritt.",
              `[Greenhouse-Hilfe](${GREENHOUSE_PARSE})`,
            ],
            [
              `[Lever](${atsPath("lever")})`,
              "Liest keine Bilder und vermutlich keine Datei, deren Text du nicht markieren kannst.",
              `[Lever-Hilfe](${LEVER_PARSING})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "Was es liest, hängt von Layout und Wortreihenfolge ab; Dateien ohne Bilder funktionieren am besten. Füllt Skills und Languages nie aus.",
              `[Workday-Dokumentation](${WORKDAY_PARSING})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "Die Stichwortsuche liest angehängte PDF-, Word-, RTF-, Text- und HTML-Dateien.",
              `[Oracle-Dokumentation](${TALEO_SEARCH})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Nimmt PDF, DOC, DOCX, RTF, HTML oder ODT bis 5 MB an.",
              `[Workable-Hilfe](${WORKABLE_FILES})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Gescannte PDFs oder PDFs aus Bildern werden nicht richtig gelesen. Auswahllisten werden nie aus deinem Lebenslauf befüllt.",
              `[SAP-Hinweis](${SAP_PARSING})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Spalten, Grafiken, Text in Bildern oder eine E-Mail-Adresse nur in Kopf- oder Fußzeile bringen es oft aus dem Tritt.",
              `[Recruitee-Hilfe](${RECRUITEE_PARSING})`,
            ],
          ],
        },
        {
          type: "p",
          text: `Das Muster ist überall gleich: echter Text, eine Lesereihenfolge, Kontaktdaten im Haupttext. Die [ATS-Ratgeber](${SEO_PATHS.ats}) haben die ausführlichen Hinweise zu jedem System.`,
        },
      ],
    },
    {
      id: "pdf-or-word",
      title: "PDF oder Word: Was solltest du schicken?",
      blocks: [
        {
          type: "ol",
          items: [
            "**Nennt die Stellenanzeige oder das Formular ein Format, nimm es.** Damit ist die Frage geklärt.",
            "**Sonst ist ein PDF mit echtem Text eine gute Wahl.** Es sieht auf jedem Bildschirm gleich aus, und alle Systeme oben lesen es.",
            "**Schick eine DOCX**, wenn dein PDF den Markier-Test nicht besteht und du den Export nicht reparieren kannst, oder wenn ein Recruiter eine bearbeitbare Datei möchte.",
            "**Halte die Datei klein.** Greenhouse hört bei 2,5 MB auf, Workable bei 5 MB. Ein Lebenslauf aus Text ist meist viel kleiner; eine große Datei bedeutet meist ein eingebettetes Bild oder eine Schrift. Lädst du Zeugnisse und Anschreiben mit hoch, achte auf die Grenze des Portals.",
          ],
        },
      ],
    },
    {
      id: "canva",
      title: "Kann ein ATS Canva-Lebensläufe lesen?",
      blocks: [
        {
          type: "p",
          text: "Canva exportiert echten Text, die Wörter sind also meist da. Das Problem ist die Reihenfolge. Ein Canva-Design besteht aus Kästen auf einer Seite, und ein Lesesystem nimmt sie womöglich in der Reihenfolge, in der sie angelegt wurden, nicht in der, in der dein Auge sie liest. So landet eine Skills-Seitenleiste mitten in einer Berufsstation, oder dein Name ganz unten.",
        },
        {
          type: "ul",
          items: [
            "Wähle ein einspaltiges Design oder verschiebe den Inhalt der Seitenleiste in die Hauptspalte.",
            "Schreib E-Mail und Telefonnummer in den Haupttext, nicht in ein Kopfband oder eine Form.",
            "Ersetze Icons (ein Telefonsymbol, ein Briefumschlag) durch Wörter: „Telefon“, „E-Mail“.",
            "Lade ein normales PDF herunter und wähle keine Option, die die Datei zu einem Bild macht.",
            "Ein Bewerbungsfoto in einem Kasten ist in Deutschland üblich, aber freiwillig. Für Online-Formulare und Bewerbungen ins Ausland lässt du es besser weg.",
            "Mach den Kopier-Test oder den Lebenslauf-Check mit der heruntergeladenen Datei.",
          ],
        },
        {
          type: "p",
          text: `Du willst ein Layout, das von Anfang an einspaltig ist? Der [Vergleich Otto vs. Canva](${comparePath("canva")}) zeigt den Unterschied bei Lebensläufen.`,
        },
      ],
    },
    {
      id: "two-columns",
      title: "Kann ein ATS einen zweispaltigen Lebenslauf lesen?",
      blocks: [
        {
          type: "p",
          text: "Manchmal. Ein Lesesystem, das stur quer über die Seite liest, mischt die beiden Spalten Zeile für Zeile: ein halber Jobtitel, dann eine halbe Fähigkeit. Eines, das Spalten versteht, liest richtig. Welches ein Arbeitgeber nutzt, weißt du nicht, und Greenhouse und Recruitee nennen Spalten beide als bekanntes Problem.",
        },
        {
          type: "p",
          text: "Der Lebenslauf-Check erkennt ein zweispaltiges Layout und zeigt, in welcher Reihenfolge er deinen Text liest. Stimmt die Reihenfolge dort nicht, geh davon aus, dass sie auch in manchen Bewerbersystemen nicht stimmt. Liest er sauber, stehst du besser da, aber eine Spalte bleibt die sicherere Wahl.",
        },
      ],
    },
    {
      id: "other-layout-details",
      title: "Kopfzeilen, Icons, Tabellen, Links und Schriften",
      blocks: [
        {
          type: "table",
          caption: "Kleinere Layout-Entscheidungen und was du tun kannst",
          head: ["Element", "Das Risiko", "Was du tust"],
          rows: [
            [
              "Kopf- und Fußzeile",
              "Greenhouse und Recruitee sagen, dass Kontaktdaten, die nur dort stehen, übersehen werden können",
              "Name, E-Mail und Telefon in den Haupttext",
            ],
            [
              "Tabellen",
              "Zellen werden womöglich in falscher Reihenfolge gelesen",
              "Nimm einfache Zeilen und Tabulatoren",
            ],
            [
              "Icons und Symbole",
              "Werden als seltsame Zeichen gelesen oder übersprungen",
              "Nimm Wörter: E-Mail, Telefon, LinkedIn",
            ],
            [
              "Links",
              "Ein Link hinter einem Wort geht womöglich verloren",
              "Zeig die Adresse als Text, etwa linkedin.com/in/deinname",
            ],
            [
              "Schriften",
              "Ungewöhnliche Schriften können Buchstaben in falsche Zeichen verwandeln",
              "Nimm eine verbreitete Schrift und mach den Kopier-Test",
            ],
            [
              "Aufzählungspunkte, fett, kursiv",
              "Für sich allein selten ein Problem",
              "Einfache runde Punkte, sparsame Formatierung",
            ],
          ],
        },
      ],
    },
    {
      id: "scanned-pdfs",
      title: "Gescannte PDFs und PDFs aus Bildern",
      blocks: [
        {
          type: "p",
          text: "Ein Scan, ein Handyfoto als PDF oder ein Design, das als Bild exportiert wurde, enthält gar keinen Text, nur Pixel. Lever und SAP sagen beide, dass ihre Leser damit nichts anfangen können. Der Test ist einfach: Kannst du im PDF kein Wort markieren, geh zurück zum Originaldokument und exportiere ein neues PDF, oder schick eine DOCX. Das gilt auch für eingescannte Zeugnisse: Lädst du sie mit hoch, gehören sie in ein eigenes Feld, nicht in die Lebenslauf-Datei.",
        },
      ],
    },
    {
      id: "the-fix",
      title: "Die Lösung: eine einspaltige Vorlage",
      blocks: [
        {
          type: "p",
          text: `Besteht deine Datei den Test nicht, ist die schnellste Lösung meist ein neues Layout, kein neuer Lebenslauf. Ottos [Lebenslauf-Vorlagen](${SEO_PATHS.resumeTemplates}) sind jeweils eine Spalte aus echtem Text, und jedes PDF wird getestet, indem es zurückgelesen wird. Zwei davon, Classic und Compact, kannst du kostenlos als PDF herunterladen. Du kannst deinen Inhalt in den [Lebenslauf-Generator](${SEO_PATHS.resumeBuilder}) einfügen und das Format wechseln, ohne etwas neu zu tippen.`,
        },
        {
          type: "p",
          text: `Du bewirbst dich über Workday? [Workday liest deinen Lebenslauf nicht richtig aus](${blogPath("workday-resume-autofill-not-working")}) erklärt, was du im Formular selbst prüfen solltest.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Kann ein ATS ein mit LaTeX erstelltes PDF lesen?",
      answer:
        "Meist ja, denn LaTeX erzeugt echten Text. Manche Schriften und Sonderzeichen kommen beim Kopieren falsch heraus, also mach den Kopier-Test oder den Lebenslauf-Check und korrigiere alles, was zu seltsamen Symbolen wird. Achte besonders auf Umlaute.",
    },
    {
      question: "Ist ein Lebenslauf aus Google Docs für ein ATS in Ordnung?",
      answer:
        "Ja. Geh auf Datei, dann Herunterladen, und wähle PDF oder Word. Beides behält echten Text. Schick keinen Freigabelink, außer das Formular fragt danach.",
    },
    {
      question: "Muss mein Lebenslauf für ein ATS eine Seite lang sein?",
      answer:
        "Nein. Die Seitenzahl ändert nichts daran, ob der Text lesbar ist. Bei der Länge geht es um den Menschen, der ihn liest: Am Anfang der Karriere ist eine Seite üblich, mit mehr Erfahrung sind in Deutschland zwei normal.",
    },
    {
      question: "Kann ein ATS Aufzählungspunkte lesen?",
      answer:
        "Ja. Einfache runde Punkte sind kein Problem. Ungewöhnliche Symbole wie Pfeile oder Häkchen aus einer Sonderschrift können zu seltsamen Zeichen werden, also teste sie.",
    },
    {
      question: "Kann ein ATS Links lesen?",
      answer:
        "Es liest den Text, den du siehst. Steckt der Link hinter einem Wort wie „Portfolio“, kann die Adresse verloren gehen, also schreib sie vollständig aus.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: [
    "workday-resume-autofill-not-working",
    "tailor-resume-with-chatgpt",
    "quantify-resume-without-numbers",
  ],
};

export default article;
