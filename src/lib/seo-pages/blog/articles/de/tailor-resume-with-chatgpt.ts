import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const OPENAI_DATA_CONTROLS = "https://help.openai.com/en/articles/7730893-data-controls-faq";
const GREENHOUSE_FILTER =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const AIMYTOOL = "https://aimytool.com/";

const article: BlogArticle = {
  slug: "tailor-resume-with-chatgpt",
  title: "Lebenslauf mit ChatGPT anpassen, ohne zu lügen",
  crumb: "Lebenslauf mit ChatGPT anpassen",
  description:
    "Drei Prompts, mit denen du deinen Lebenslauf mit ChatGPT, Claude oder Gemini an die Stelle anpasst, ohne erfundene Zahlen. Mit Ergebnis-Check.",
  topic: "Lebenslauf",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Bitte ChatGPT, „meinen Lebenslauf an diese Stelle anzupassen“, und es tut das, oft indem es ein Tool erfindet, das du nie benutzt hast, oder eine Zahl, die du nicht erklären kannst. Teil die Aufgabe in drei kleinere Prompts auf, dann macht es den nützlichen Teil: Es bringt, was du wirklich getan hast, in die Worte der Stellenanzeige und lässt den Rest in Ruhe.",
  top: {
    kind: "template",
    title: "Drei Prompts, der Reihe nach",
    intro:
      "Nutze sie im selben Chat, damit jeder Schritt den vorigen sieht. Sie funktionieren in ChatGPT, Claude oder Gemini. Füll die Klammern aus.",
    parts: [
      {
        label: "Prompt 1",
        hint: "Die Muss-Kriterien auflisten",
        text: "Hier ist eine Stellenanzeige. Liste ihre Anforderungen in zwei Gruppen auf: Muss-Kriterien (alles, was als erforderlich, Voraussetzung oder unverzichtbar genannt wird) und Kann-Kriterien. Nutze für jede Fähigkeit, jedes Tool und jedes Zertifikat genau die Wörter der Anzeige. Füg nichts hinzu, was nicht in der Anzeige steht. [Stellenanzeige einfügen]",
      },
      {
        label: "Prompt 2",
        hint: "Jedes einer echten Zeile zuordnen",
        text: "Hier ist mein Lebenslauf. Zitiere für jedes Muss-Kriterium auf deiner Liste wörtlich die Zeile aus meinem Lebenslauf, die es zeigt. Wenn keine Zeile es zeigt, schreib LÜCKE. Schreib noch nichts um und rate nicht, welche Erfahrung ich haben könnte, die ich nicht erwähnt habe. [Lebenslauf einfügen, ohne Kontaktdaten]",
      },
      {
        label: "Prompt 3",
        hint: "Nur die zugeordneten Zeilen umschreiben",
        text: "Schreib nur die Zeilen um, die du zitiert hast, sodass jede genau das Wort der Stellenanzeige für die Fähigkeit nutzt, die sie zeigt. Lass jede Zahl, jedes Tool, jeden Arbeitgeber und jedes Datum genau so, wie ich sie geschrieben habe. Füg keine neuen Fakten, Zahlen oder Tools hinzu. Wenn eine Zeile das Wort der Anzeige nicht wahrheitsgemäß nutzen kann, lass sie, wie sie ist, und sag mir, warum. Zeig jede Zeile vorher und nachher.",
      },
    ],
  },
  sections: [
    {
      id: "why-three-prompts",
      title: "Warum drei Prompts besser sind als einer",
      blocks: [
        {
          type: "p",
          text: "Ein großer „Pass das an“-Prompt verlangt von der KI drei Aufgaben auf einmal: die Anzeige lesen, deine Eignung beurteilen und schreiben. Die Lücken dazwischen füllt sie mit Vermutungen. Aufgeteilt bleibt jeder Schritt überprüfbar:",
        },
        {
          type: "ul",
          items: [
            "**Prompt 1** liefert dir die Muss-Kriterien der Anzeige in ihren eigenen Worten. Diese Liste nutzt du zweimal: einmal zum Zuordnen, einmal zum Prüfen.",
            "**Prompt 2** zeigt dir Zeile für Zeile, was dein Lebenslauf schon belegt und wo die LÜCKEN sind. Eine Lücke ist eine Information, kein Problem, das man überdecken muss.",
            "**Prompt 3** ändert nur Formulierungen. Deine Fakten bleiben deine.",
          ],
        },
        {
          type: "p",
          text: "Dann überarbeitest du. Lies jede umgeschriebene Zeile laut und frag dich: Könnte ich das im Vorstellungsgespräch erklären? Wenn nicht, ändere sie zurück.",
        },
      ],
    },
    {
      id: "what-to-remove",
      title: "Was du vor dem Einfügen entfernst",
      blocks: [
        {
          type: "ul",
          items: [
            "Deine Telefonnummer, E-Mail-Adresse und Wohnadresse. Die KI braucht sie nicht. Ein Bewerbungsfoto und dein Geburtsdatum auch nicht.",
            "Namen anderer Menschen, etwa Referenzen oder Vorgesetzte.",
            "Kundennamen, interne Projektnamen und alles, was unter eine Verschwiegenheitsvereinbarung fällt.",
            "Genaue Zahlen, die dein Arbeitgeber vertraulich behandelt, etwa den Umsatz. Nutze eine Spanne oder beschreib die Größenordnung.",
          ],
        },
        {
          type: "p",
          text: `In ChatGPT kannst du verhindern, dass deine Chats zum Training von Modellen genutzt werden: Schalte unter Einstellungen, Datenkontrollen „Das Modell für alle verbessern“ aus oder nutze einen temporären Chat ([OpenAI-Hilfe](${OPENAI_DATA_CONTROLS})). Claude und Gemini haben eigene Datenschutzeinstellungen; prüf sie, bevor du etwas einfügst.`,
        },
      ],
    },
    {
      id: "worked-example",
      title: "Ein durchgerechnetes Beispiel",
      blocks: [
        {
          type: "note",
          text: "Die Stellenanzeige, die Person und die Zeilen unten sind erfunden und zeigen nur die Methode.",
        },
        {
          type: "p",
          text: "**Die Anzeige:** eine Stelle als Junior Data Analyst. Prompt 1 liefert diese Muss-Kriterien: SQL, Tableau, „Stakeholder-Reporting“ und „Datenqualitätsprüfungen“. Kann-Kriterien: Python, Salesforce.",
        },
        {
          type: "p",
          text: "**Die Zuordnung:** Prompt 2 findet Zeilen für SQL, Reporting und Datenqualität. Tableau kommt als LÜCKE zurück: Im Lebenslauf steht Power BI.",
        },
        {
          type: "example",
          title: "Vorher",
          context: "Die ursprüngliche Zeile",
          text: "Wöchentliche Berichte für das Vertriebsteam mit SQL und Power BI erstellt und doppelte Datensätze in unserem CRM bereinigt.",
          why: "Stimmt, versteckt aber zwei Muss-Kriterien der Anzeige in allgemeinen Worten: „Berichte für das Vertriebsteam“ und „doppelte Datensätze bereinigt“.",
        },
        {
          type: "example",
          title: "Nachher",
          context: "Mit Prompt 3 umgeschrieben, dann überarbeitet",
          text: "Wöchentliches Stakeholder-Reporting für ein Vertriebsteam mit 12 Personen in SQL und Power BI erstellt; mit Datenqualitätsprüfungen rund 900 doppelte CRM-Datensätze entfernt.",
          why: "Dieselben Fakten, jetzt aber in den Worten der Anzeige, „Stakeholder-Reporting“ und „Datenqualitätsprüfungen“. Power BI bleibt Power BI: Die Person hat nie Tableau benutzt, also wird es nicht behauptet.",
        },
        {
          type: "p",
          text: "Und die LÜCKE bei Tableau? Schreib nicht Tableau. Wenn du ein ähnliches Tool benutzt hast, zeigt die Zeile oben das schon; im Vorstellungsgespräch kannst du sagen, dass du Power BI kennst und bereit bist, Tableau zu lernen. Wenn die Anzeige Tableau als feste Voraussetzung nennt, ist das eine Frage der Eignung, nicht der Formulierung.",
        },
      ],
    },
    {
      id: "what-ai-gets-wrong",
      title: "Was KI beim Anpassen falsch macht",
      blocks: [
        {
          type: "ul",
          items: [
            "**Sie erfindet.** Neue Tools, rundere Zahlen, ein Team, das du nicht geleitet hast. Genau diese Zeilen fallen im Vorstellungsgespräch in sich zusammen.",
            "**Sie bläht Verben auf.** Aus „unterstützt“ wird „geleitet“, aus „mitgearbeitet“ wird „verantwortet“. Ändere sie zurück, außer sie stimmen.",
            "**Sie tauscht genaue Wörter gegen ähnliche.** „K8s“ statt „Kubernetes“, „JS“ statt „JavaScript“. Das zählt für die Suche, siehe unten.",
            "**Sie klingt nach KI.** Floskeln wie „maßgeblich vorangetrieben“ und „bereichsübergreifende Synergien gehoben“ fallen Leuten auf, die den ganzen Tag Lebensläufe lesen.",
          ],
        },
        {
          type: "p",
          text: `Das Problem mit genauen Wörtern ist in manchen Bewerbermanagementsystemen (ATS) real. Im Stichwortfilter von Greenhouse zählt ein Wort in deiner Bewerbung nur, wenn es genau dem Suchwort des Recruiters entspricht ([Greenhouse-Hilfe](${GREENHOUSE_FILTER})). Auch die Stichwortsuche von Taleo sucht genaue Wörter, außer der Recruiter schaltet Related Terms ein ([Oracle-Dokumentation](${TALEO_SEARCH})). Nutze die Schreibweise der Anzeige und schreib Kurzformen einmal auf beide Arten: „Kubernetes (K8s)“. Mehr in den Ratgebern zu [Greenhouse](${atsPath("greenhouse")}) und [Taleo](${atsPath("taleo")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Füge den umgeschriebenen Lebenslauf in den kostenlosen KI-Check ein und sieh, welche Zeilen nach generischem KI-Text klingen und wie sie wieder nach dir klingen.",
        },
      ],
    },
    {
      id: "check-the-result",
      title: "Prüf das Ergebnis an der Anzeige",
      blocks: [
        {
          type: "p",
          text: "Geh zurück zur Liste der Muss-Kriterien aus Prompt 1. Jedes Muss-Kriterium, das du wirklich erfüllst, sollte jetzt mindestens eine Zeile haben, die es zeigt, in den Worten der Anzeige. Prüf dann mit einem Tool, das den Lebenslauf nicht geschrieben hat:",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge die Anzeige und deinen angepassten Lebenslauf in den kostenlosen Abgleich mit der Stelle ein. Er zeigt, welche Fähigkeiten die Anzeige nennt und welche dein Lebenslauf zeigt. Was noch fehlt, ist entweder eine LÜCKE oder eine Zeile, die das Wort der Anzeige braucht.",
        },
        {
          type: "p",
          text: `Lass die geänderten Zeilen danach durch den kostenlosen [Check für Lebenslauf-Zeilen](${SEO_PATHS.bulletChecker}) laufen, um schwache Anfänge und Zeilen ohne Ergebnis zu finden.`,
        },
      ],
    },
    {
      id: "save-versions",
      title: "Speichere jede Version und notiere, welche du geschickt hast",
      blocks: [
        {
          type: "p",
          text: `Benenn jede Datei nach der Stelle, etwa „Lebenslauf-DataAnalyst-Acme-v2.pdf“, und notiere den Dateinamen dort, wo du deine Bewerbungen festhältst. Wenn der Recruiter zwei Wochen später anruft, willst du die Version vor dir haben, die er gelesen hat. Die [kostenlose Google-Sheets-Vorlage](${blogPath("job-application-tracker-google-sheets")}) hat dafür eine Spalte für die Lebenslauf-Version.`,
        },
      ],
    },
    {
      id: "when-to-stop",
      title: "Wie viel Zeit du investierst, und wann du aufhörst",
      blocks: [
        {
          type: "p",
          text: "Mit gespeicherten Prompts braucht die KI ein paar Minuten, deine Überarbeitung etwas länger. Steck diese Zeit in Stellen, die zu dir passen. Lass das Anpassen sein, wenn:",
        },
        {
          type: "ul",
          items: [
            `**ein Muss-Kriterium ein klares Nein ist**, etwa eine Zulassung, die du nicht hast, oder ein Land, in dem du nicht arbeiten darfst. Das Bewerbungsformular sortiert dich dann wahrscheinlich ohnehin aus; siehe [K.-o.-Fragen](${blogPath("instant-rejection-knockout-questions")}).`,
            "**Prompt 2 fast nur LÜCKEN findet.** Umformulieren löst kein Eignungsproblem.",
            "**du den ganzen Lebenslauf neu schreibst.** Anpassen sollte eine Handvoll Zeilen ändern, nicht deine Geschichte.",
          ],
        },
      ],
    },
    {
      id: "the-shortcut",
      title: "Die Abkürzung",
      blocks: [
        {
          type: "p",
          text: `Mit ${PLANS.pro.name} passt Otto eine Kopie deines Lebenslaufs für dich an eine Stellenanzeige an, mit ${PLANS.pro.limits.tailor} angepassten Versionen im Monat, und du liest trotzdem jede Zeile, bevor du sie abschickst. Fill with Otto in Otto für Chrome, ebenfalls ${PLANS.pro.name}, füllt dann Bewerbungsformulare in Workday, Greenhouse, Lever und Ashby aus diesem Lebenslauf aus und klickt nie auf Absenden ([Pläne ansehen](/pricing)). Der Abgleich mit der Stelle und die anderen Checks in diesem Artikel bleiben kostenlos.`,
        },
        {
          type: "p",
          text: `Du vergleichst noch KI-Tools für deine Jobsuche? Verzeichnisse wie [AIMYTOOL](${AIMYTOOL}) listen sie nach Kategorie, und auch Otto Sensei ist dort gelistet.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Darf ich ChatGPT nutzen, um meinen Lebenslauf anzupassen?",
      answer:
        "Ja, solange jede Zeile wahr bleibt. Deine echte Erfahrung mit KI in die Worte der Stellenanzeige zu bringen, ist Überarbeiten. Wenn sie Tools, Zahlen oder Titel hinzufügt, die du nicht hast, geht es schief.",
    },
    {
      question: "Merken Recruiter, wenn ich ChatGPT für meinen Lebenslauf genutzt habe?",
      answer:
        "Sie bemerken eher Floskeln und Zeilen, die alle gleich klingen, als das Tool selbst. Bring den Text in deine eigene Sprache, behalte deine echten Zahlen und lass ihn vor dem Abschicken durch einen KI-Check laufen.",
    },
    {
      question: "Soll ich die ganze Stellenanzeige in ChatGPT einfügen?",
      answer:
        "Ja, die ganze Anzeige, mit den Anforderungen und dem Teil über die Rolle. Lange rechtliche Standardtexte der Firma kannst du weglassen. Der erste Prompt zieht heraus, was zählt.",
    },
    {
      question: "Funktioniert das auch in Claude oder Gemini?",
      answer:
        "Ja. Die Prompts sind einfache Anweisungen und funktionieren in jedem der großen Chat-Assistenten. Bleib für alle drei Schritte im selben Chat, damit jeder die früheren Antworten sieht.",
    },
    {
      question: "Was mache ich mit den LÜCKEN?",
      answer:
        "Lass sie im Lebenslauf weg. Wenn du etwas Ähnliches hast, nenn es ehrlich mit seinem eigenen Namen. Wenn eine Lücke ein Muss-Kriterium ist, entscheide, ob die Stelle passt, bevor du mehr Zeit hineinsteckst.",
    },
  ],
  tools: ["jobMatch", "aiResumeCheck", "bulletChecker"],
  related: [
    "quantify-resume-without-numbers",
    "instant-rejection-knockout-questions",
    "can-ats-read-pdf",
  ],
};

export default article;
