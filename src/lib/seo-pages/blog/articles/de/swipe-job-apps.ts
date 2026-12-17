import { FREE_JOB_MATCHES } from "@/config/plans";
import { planPrice } from "@/lib/billing/prices";
import { ROUTES } from "@/components/site/routes";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { blogPath } from "../../../paths";

// Each app's own page, read 2026-12-17. Prices change; the article says when they were read.
const SORCE_APP = "https://apps.apple.com/us/app/sorce-ai-job-search/id6504584959";
const SORCE_YC = "https://www.ycombinator.com/companies/sorce";
const IRIS_SITE = "https://irisjobs.live";
const IRIS_APP = "https://apps.apple.com/app/id6761863089";
const JOBSWIPE_APP = "https://apps.apple.com/us/app/-/id949875493";

const PRO = planPrice("pro", "month");

const article: BlogArticle = {
  slug: "swipe-job-apps",
  title: "Tinder für Jobs: 4 Job-Apps zum Swipen im Vergleich",
  crumb: "Job-Apps zum Swipen",
  description:
    "Tinder für Jobs: Sorce, Iris, JobSwipe und Otto Sensei im Vergleich. Welche sich für dich bewerben, welche nur die Stelle merken und was sie 2026 kosten.",
  topic: "Jobsuche",
  published: "2026-12-17",
  updated: "2026-12-17",
  author: BLOG_AUTHOR,
  lead: "Ja, es gibt Job-Apps, die wie Tinder funktionieren: Du siehst eine Stelle nach der anderen und wischst nach rechts oder links. Der große Unterschied ist, was ein Wisch nach rechts bewirkt. Bei Sorce und Iris schickt er eine Bewerbung für dich ab. Bei JobSwipe und Otto Sensei merkt er die Stelle, und du bewirbst dich selbst. So schneiden die vier ab, mit den Preisen vom 17. Dezember 2026.",
  top: {
    kind: "checklist",
    title: "In 30 Sekunden die passende App",
    intro: "Beantworte diese Fragen und spring dann zur App, die zu dir passt.",
    items: [
      "Soll eine App die Bewerbungen für dich abschicken? Sieh dir Sorce (iPhone) oder Iris (iPhone, Android, Web) an.",
      "Willst du eine kostenlose Merkliste und dich selbst bewerben? JobSwipe (iPhone).",
      "Willst du jeden Tag Stellen, die zu deinem Lebenslauf passen, per Swipe gemerkt, und dich selbst bewerben? Otto Sensei (jeder Browser).",
      "Unsicher? Fang mit einer App an, die merkt, nicht mit einer, die abschickt, damit nichts rausgeht, was du nicht gelesen hast.",
    ],
  },
  sections: [
    {
      id: "compared",
      title: "Die vier Apps im Überblick",
      blocks: [
        {
          type: "table",
          caption:
            "Was ein Wisch nach rechts in jeder App bewirkt, laut der Seite der jeweiligen App (gelesen am 17. Dezember 2026; Preise in US-Dollar)",
          head: ["App", "Wo", "Wisch nach rechts", "Preis"],
          rows: [
            [
              `[Sorce](${SORCE_APP})`,
              "iPhone",
              "Ihre KI bewirbt sich auf der Website des Unternehmens",
              "Kostenloser Download; In-App-Pässe, etwa $14.99 pro Woche oder $39.99 pro Monat",
            ],
            [
              `[Iris](${IRIS_SITE})`,
              "iPhone, Android, Web",
              "Ihre KI füllt die Bewerbung aus und schickt sie ab",
              "Startet kostenlos; ein Testplan für $9.99 umfasst 30 Bewerbungen alle 14 Tage",
            ],
            [
              `[JobSwipe](${JOBSWIPE_APP})`,
              "iPhone",
              "Setzt die Stelle auf deine Merkliste",
              "Kostenlos, ohne In-App-Käufe",
            ],
            [
              `[Otto Sensei](${ROUTES.home})`,
              "Webbrowser, dazu eine Chrome-Erweiterung",
              "Merkt die Stelle; du bewirbst dich selbst",
              `Kostenlos: ${FREE_JOB_MATCHES} passende Stellen am Tag. Pro: ${PRO} im Monat`,
            ],
          ],
        },
        {
          type: "p",
          text: "Preise in Apps ändern sich oft, und der App Store listet jeden In-App-Kauf, ohne immer zu sagen, zu welchem Plan er gehört. Prüf den Preis in der App, bevor du zahlst.",
        },
      ],
    },
    {
      id: "apply-or-save",
      title: "Wischen zum Bewerben oder zum Merken?",
      blocks: [
        {
          type: "p",
          text: "Das ist die Entscheidung, auf die es ankommt. Eine App, die per Swipe bewirbt, macht aus einer Geste eine abgeschickte Bewerbung. Das ist schnell, und es ist das Hauptversprechen von Sorce und Iris. Der Preis ist die Kontrolle: Du siehst weder das Formular noch die Vorauswahlfragen noch die Antworten, bevor sie rausgehen.",
        },
        {
          type: "p",
          text:
            "Eine App, die per Swipe merkt, baut nur eine Liste. Du öffnest weiter jede Stelle und bewirbst dich, aber du entscheidest, was ins Formular kommt. Das zählt vor allem bei Formularen mit K.-o.-Fragen, etwa zur Arbeitserlaubnis, zu Jahren an Berufserfahrung oder zu einer nötigen Lizenz. Eine falsche Antwort dort kann die Bewerbung beenden, bevor ein Mensch sie liest ([wie K.-o.-Fragen funktionieren](" +
            blogPath("instant-rejection-knockout-questions") +
            ")).",
        },
        {
          type: "ul",
          items: [
            "**Wähle Wischen zum Bewerben**, wenn du dich auf viele ähnliche Stellen bewirbst, deine Antworten sich kaum ändern und Tempo wichtiger ist als jede einzelne Bewerbung.",
            "**Wähle Wischen zum Merken**, wenn du dich auf weniger, besser passende Stellen bewirbst, die Formulare unterschiedliche Fragen stellen oder du deinen Lebenslauf für jede anpassen willst.",
          ],
        },
      ],
    },
    {
      id: "sorce",
      title: "Sorce: nach rechts wischen, und eine KI bewirbt sich",
      blocks: [
        {
          type: "p",
          text: `Sorce ist eine iPhone-App eines Y-Combinator-Unternehmens. Laut seiner YC-Seite bewirbt sich sein KI-Agent in deinem Namen auf der Website des Unternehmens, wenn du nach rechts wischst ([Y Combinator](${SORCE_YC})). Der Download ist kostenlos. Der App Store listet In-App-Käufe, darunter einen Wochenpass für $14.99, einen Monatspass für $39.99 und Credit-Pakete ([App Store](${SORCE_APP})).`,
        },
        {
          type: "p",
          text: "Die App passt zu Leuten, die Masse wollen und kein Problem damit haben, dass eine Software Formulare für sie beantwortet. Wenn du Android nutzt oder am Laptop arbeiten willst, ist sie heute keine Option.",
        },
      ],
    },
    {
      id: "iris",
      title: "Iris: dieselbe Idee auf mehr Geräten",
      blocks: [
        {
          type: "p",
          text: `Iris nennt sich „das Tinder für Jobs mit einer KI, die sich bewirbt“. Bei einem Wisch nach rechts füllt ihre KI die Bewerbung aus und schickt sie ab. Iris läuft auf iPhone, Android und im Web, startet kostenlos ohne Karte und nennt einen Testplan für $9.99 mit 30 Bewerbungen alle 14 Tage ([Iris](${IRIS_SITE})). Der App Store zeigt außerdem teurere Monats- und Quartalspläne, bis zu $59.99 im Monat ([App Store](${IRIS_APP})).`,
        },
      ],
    },
    {
      id: "jobswipe",
      title: "JobSwipe: eine kostenlose Merkliste",
      blocks: [
        {
          type: "p",
          text: `JobSwipe ist die einfachste der vier: nach rechts wischen setzt eine Stelle auf die Merkliste, nach links löscht sie. Die App deckt Teilzeit, Vollzeit, Studentenjobs, Stellen für Absolventen, Remote-Jobs und Einstiegsstellen ab, und der App Store führt sie als kostenlos ohne In-App-Käufe ([App Store](${JOBSWIPE_APP})). Sie bewirbt sich nicht für dich, du gehst also weiter auf die Seite jeder Stelle.`,
        },
      ],
    },
    {
      id: "otto-sensei",
      title: "Otto Sensei: Stellen passend zu deinem Lebenslauf",
      blocks: [
        {
          type: "p",
          text: "Otto Sensei ist unser eigenes Produkt, lies diesen Teil also mit diesem Wissen. Otto liest jeden Tag offene Stellen von den Karriereseiten der Unternehmen und aus öffentlichen Job-Feeds und gleicht sie mit deinem Lebenslauf ab. Auf der Seite Jobs kommen sie als Kartenstapel, eine Karte nach der anderen:",
        },
        {
          type: "ul",
          items: [
            "**Wisch nach rechts**, um eine Stelle zu merken. Jede Karte fragt außerdem, was dir an der Stelle gefällt: die Rolle, das Unternehmen, der Ort oder die Skills, die du mit ihr teilst.",
            "**Wisch nach links**, um sie zu überspringen. Otto fragt nach dem Grund (die Rolle, das Level, der Ort, die Skills oder etwas anderes). Nach drei Absagen für dasselbe Level, denselben Ort oder dieselbe Art von Rolle innerhalb von 60 Tagen lässt Otto diese Stellen aus deinen Treffern weg. Dein eigenes Level und die Rolle, nach der du gefragt hast, lässt Otto nie weg.",
            "**Du bewirbst dich selbst.** Otto klickt nie auf Absenden. Mit Pro füllt die Chrome-Erweiterung die Bewerbung im Formular der Stelle aus deinem Lebenslauf aus, und du prüfst sie und schickst sie ab.",
          ],
        },
        {
          type: "p",
          text: `Es läuft im Browser, du musst also nichts installieren, um es auszuprobieren. Kostenlos zeigt Otto ${FREE_JOB_MATCHES} passende Stellen am Tag. Pro kostet ${PRO} im Monat und zeigt alle Treffer, mit Filtern, einem angepassten Lebenslauf für jede Stelle und dem Ausfüllen der Formulare durch die Erweiterung ([Preise](${ROUTES.pricing})).`,
        },
        { type: "tool", tool: "jobMatch" },
      ],
    },
    {
      id: "tips",
      title: "So holst du mehr aus jeder Job-App zum Swipen",
      blocks: [
        {
          type: "ol",
          items: [
            "**Bring deinen Lebenslauf vorher auf den neuesten Stand.** Jede App hier sucht Stellen oder bewirbt sich auf seiner Grundlage, ein alter Lebenslauf bringt also schlechtere Treffer und schlechtere Bewerbungen.",
            "**Wisch in einer kurzen Runde pro Tag.** Zehn überlegte Swipes sind mehr wert als hundert schnelle, denn jeder Wisch nach rechts ist entweder eine Bewerbung oder eine Stelle, um die du dich kümmern musst.",
            "**Wenn die App fragt, überspring mit Grund.** So lernt der Stapel, was du nicht willst.",
            "**Öffne gemerkte Stellen am selben Tag.** Anzeigen verschwinden ohne Vorwarnung, und eine gemerkte Stelle, die du nie öffnest, ist eine, auf die du dich nie beworben hast.",
            "**Halte fest, was du abgeschickt hast.** Notier Unternehmen, Rolle, Datum und Version des Lebenslaufs, damit dich der Anruf eines Recruiters nicht raten lässt.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Gibt es ein Tinder für Jobs?",
      answer:
        "Ja. Sorce, Iris, JobSwipe und Otto Sensei zeigen eine Stelle nach der anderen, und du wischst nach rechts oder links. Sorce und Iris bewerben sich bei einem Wisch nach rechts für dich; JobSwipe und Otto Sensei merken die Stelle, und du bewirbst dich selbst.",
    },
    {
      question: "Welche Job-App zum Swipen ist kostenlos?",
      answer: `JobSwipe ist als kostenlos ohne In-App-Käufe gelistet. Otto Sensei ist kostenlos für ${FREE_JOB_MATCHES} passende Stellen am Tag. Sorce und Iris lassen sich kostenlos laden, aber viele Bewerbungen brauchen einen bezahlten Pass oder Plan.`,
    },
    {
      question: "Ist es sicher, eine App Bewerbungen für mich abschicken zu lassen?",
      answer:
        "Es ist ein Tausch: Du sparst Zeit, siehst aber die Antworten nicht, die rausgehen. Vorauswahlfragen zu Arbeitserlaubnis, Erfahrung oder Lizenzen können dich in Sekunden aussortieren, prüf also, wie die App sie beantwortet, bevor du sie bewerben lässt.",
    },
    {
      question: "Gibt es Job-Apps zum Swipen für Android?",
      answer:
        "Iris ist für iPhone, Android und das Web gelistet. Otto Sensei läuft in jedem Browser. Sorce und JobSwipe sind in Apples App Store gelistet.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: ["how-to-get-past-ats", "instant-rejection-knockout-questions", "why-am-i-not-getting-interviews"],
};

export default article;
