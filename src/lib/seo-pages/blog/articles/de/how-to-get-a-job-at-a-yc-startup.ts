import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, startupFacetPath } from "../../../paths";

const YC_FIRST_ENGINEER = "https://www.ycombinator.com/blog/how-to-hire-your-first-engineer";
const YC_JOBS = "https://www.ycombinator.com/jobs";
const YC_DIRECTORY = "https://www.ycombinator.com/blog/the-yc-directory";
const HN_JOBS = "https://news.ycombinator.com/jobs";
const HN_FAQ = "https://news.ycombinator.com/newsfaq.html";

const article: BlogArticle = {
  slug: "how-to-get-a-job-at-a-yc-startup",
  title: "So bekommst du einen Job bei einem YC-Startup",
  crumb: "Job bei einem YC-Startup",
  description:
    "Wie Startups von Y Combinator einstellen, wie du Work at a Startup nutzt, worauf Gründer bei frühen Leuten achten, und eine Nachricht an einen Gründer.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Die meisten YC-Startups sind klein, und die Gründer stellen selbst ein. Die sichersten Wege hinein sind YCs eigene Jobbörse Work at a Startup, auf der Gründer dich finden können, und eine kurze, konkrete Nachricht an einen Gründer über sein Produkt. Zeig, dass du genau das schon gebaut oder gemacht hast, was sie brauchen, und dass man gut mit dir arbeiten kann.",
  top: {
    kind: "template",
    title: "Eine Nachricht an einen YC-Gründer",
    intro:
      "Nutze zuerst das Produkt, dann schick das per E-Mail oder LinkedIn. Bleib unter etwa 100 Wörtern. YC-Firmen arbeiten meist auf Englisch; schreib auf Englisch, außer das Team ist erkennbar deutschsprachig, und dann im Startup-üblichen Du.",
    parts: [
      {
        label: "Einstieg",
        hint: "Zeig, dass du ihr Produkt kennst",
        text: "Hallo [Vorname], ich [nutze / teste / verfolge] [Produkt] seit [Zeitraum oder wofür], und [eine konkrete Beobachtung: eine Funktion, die dir gefällt, ein Problem, das es löst, eine Ecke, die du verbessern würdest].",
      },
      {
        label: "Beleg",
        hint: "Eine Tatsache, die zeigt, dass du helfen kannst",
        text: "Ich bin [deine Rolle] und habe [das Relevanteste, was du gebaut, ausgeliefert, verkauft oder repariert hast, mit einer Zahl, falls du eine hast]. Ich habe gesehen, dass ihr eine Person für [Rolle] sucht [auf Work at a Startup / auf eurer Karriereseite].",
      },
      {
        label: "Bitte",
        hint: "Klein und leicht zuzusagen",
        text: "Hättest du diese oder nächste Woche Zeit für ein Gespräch von 15 Minuten? Hier ist [ein Link zu deiner Arbeit, deinem Portfolio oder GitHub]. Danke, [dein Name]",
      },
    ],
  },
  sections: [
    {
      id: "how-yc-startups-hire",
      title: "Wie YC-Startups einstellen",
      blocks: [
        {
          type: "p",
          text: `In einer Firma mit ein paar Leuten gibt es kein Recruiting-Team. Die Gründer schreiben die Anzeige, lesen die Bewerbungen und führen die Gespräche. YCs eigener Rat an Gründer, von Harj Taggar, setzt persönliche Netzwerke an die erste Stelle: Sie seien mit Abstand die wichtigste Quelle, und jemanden einzustellen, mit dem man schon gearbeitet hat, sei die beste Option ([Y Combinator](${YC_FIRST_ENGINEER})).`,
        },
        {
          type: "p",
          text: "Derselbe Text beschreibt einen kurzen Ablauf: ein erstes Gespräch vor den Interviews vor Ort, die Interviews vor Ort, dann ein Angebot, und bei jedem Schritt zählt Tempo. Er hält auch fest, dass der Einstieg als eine der ersten Personen eine viel größere Entscheidung ist als der Wechsel in ein großes Unternehmen, deshalb stecken Gründer echte Mühe in ihren Pitch. Rechne damit, dass sie dir die Firma genauso verkaufen, wie sie dich prüfen.",
        },
        {
          type: "p",
          text: "Was das für dich heißt: Komm den Gründern unter die Augen, über YCs Jobbörse, einen gemeinsamen Kontakt oder eine direkte Nachricht, und mach es ihnen leicht, schnell Ja zu sagen.",
        },
      ],
    },
    {
      id: "work-at-a-startup",
      title: "Nutze Work at a Startup richtig",
      blocks: [
        {
          type: "p",
          text: `Work at a Startup ist YCs Jobbörse, und sie listet nur YC-Firmen. YC sagt, du kannst dich mit einem einzigen Profil auf Tausende Startup-Jobs bewerben und YC-Gründer dich kontaktieren lassen oder Firmen privat durchstöbern ([Y Combinator](${YC_JOBS})). Die Rollen umfassen Engineering, Design, Produkt, Vertrieb, Marketing, Support, Operations, Recruiting und Wissenschaft, mit einem Bereich für Remote-Jobs.`,
        },
        {
          type: "ol",
          items: [
            "**Schreib das Profil für einen Gründer, der es nachts überfliegt.** Beginne mit dem, was du gebaut, verkauft oder geleitet hast, in ein oder zwei Zeilen mit Zahlen.",
            "**Sag, was du willst.** Rolle, Phase, Ort oder remote, und ob du ein Visum brauchst. Vage Profile bekommen weniger Nachrichten.",
            "**Verlinke Belege.** Ein GitHub, ein Portfolio, ein gestartetes Produkt, eine Vertriebspräsentation, die du geschrieben hast. Gründer klicken oft, bevor sie lesen.",
            "**Bewirb dich auf eine kurze Liste.** Lies die Seite jeder Firma und wähle die, an deren Problem du jahrelang gern arbeiten würdest.",
            "**Antworte schnell.** Schreibt dir ein Gründer, antworte möglichst am selben Tag.",
          ],
        },
        {
          type: "p",
          text: `YCs öffentliches Firmenverzeichnis hat außerdem einen Filter für Firmen, die einstellen ([YC-Blog](${YC_DIRECTORY})). Nutze es, um dich über eine Firma zu informieren, bevor du dich bewirbst.`,
        },
      ],
    },
    {
      id: "what-founders-look-for",
      title: "Worauf Gründer achten",
      blocks: [
        {
          type: "p",
          text: `YC rät Gründern, ihre Kriterien für die Wunschbesetzung in zwei Gruppen aufzuschreiben, mit Fragen wie „Ist die Person eine gute Engineerin?“ und „Würde ich produktiv mit ihr arbeiten?“, und Stärken gegen Schwächen abzuwägen, statt alles zu verlangen ([Y Combinator](${YC_FIRST_ENGINEER})). In der Praxis heißt das meist:`,
        },
        {
          type: "ul",
          items: [
            "**Belege, dass du die Arbeit mit wenig Anleitung schaffst.** Dinge, die du selbst ausgeliefert, abgeschlossen oder repariert hast, nicht nur, was dein Team gemacht hat.",
            "**Breite.** In einer kleinen Firma machst du Teile von drei Jobs. Zeig die Ränder: die Engineerin, die mit Kunden gesprochen hat, den Marketer, der SQL geschrieben hat.",
            "**Echtes Interesse an ihrem Problem.** Das Produkt genutzt oder in ihrer Branche gearbeitet zu haben, zählt viel.",
            "**Gut in der Zusammenarbeit.** Klares Schreiben, schnelle Antworten und direkte Antworten im Gespräch gehören zum Test.",
          ],
        },
        {
          type: "note",
          text: "Diese Liste ist unsere Lesart von YCs Rat an Gründer, keine Checkliste, die eine YC-Firma veröffentlicht. Jeder Gründer stellt anders ein.",
        },
      ],
    },
    {
      id: "outreach-that-works",
      title: "Kontaktaufnahme, die funktioniert",
      blocks: [
        {
          type: "ol",
          items: [
            "**Nutze zuerst das Produkt,** oder lies die Dokumentation und die Launch-Beiträge. Deine erste Zeile sollte das beweisen.",
            "**Finde den richtigen Gründer.** Den CTO für Engineering-Rollen, den CEO für die meisten anderen. Die Namen stehen auf der Seite der Firma im YC-Verzeichnis und auf ihrer Website.",
            "**Schick die dreiteilige Nachricht oben.** Ein Einstieg, ein Beleg, eine kleine Bitte.",
            "**Frag einmal nach,** etwa eine Woche später, mit etwas Neuem: eine kurze Idee, ein Fehler, den du gefunden hast, eine kleine Arbeitsprobe.",
            "**Bewirb dich auch regulär.** Die Nachricht ersetzt die Bewerbung nicht; sie sorgt dafür, dass jemand sie liest.",
          ],
        },
        {
          type: "example",
          title: "Eine ausgefüllte Nachricht",
          context: "Erfunden; eine Designerin schreibt einem YC-Gründer",
          text: "Hallo Sam, ich plane seit einem Monat die Sprints meines Teams mit Tidepool, und die Ansicht zum Verschieben per Drag-and-drop ist die beste, die ich kenne; der leere Zustand bei neuen Projekten hat allerdings zwei aus meinem Team verwirrt. Ich bin Produktdesignerin und habe bei einer SaaS-Firma mit 40 Leuten das Onboarding neu gestaltet, wodurch sich die Support-Tickets zur Einrichtung etwa halbiert haben. Ich habe gesehen, dass ihr auf Work at a Startup eine Founding Designerin sucht. Hättest du nächste Woche 15 Minuten für ein Gespräch? Portfolio: [Link]. Danke, Lee",
          why: "Sie zeigt echte Nutzung, bietet eine kleine, nützliche Beobachtung, nennt ein relevantes Ergebnis und bittet um sehr wenig.",
        },
      ],
    },
    {
      id: "hacker-news",
      title: "Lass Hacker News nicht aus",
      blocks: [
        {
          type: "p",
          text: `Y Combinator betreibt Hacker News, und dort erscheinen Stellenanzeigen von Startups, die YC finanziert hat; der Rest steht auf der [Jobseite](${HN_JOBS}) ([Hacker-News-FAQ](${HN_FAQ})). Auch der monatliche Thread „Who is hiring?“ enthält viele YC-Firmen, oft mit der E-Mail-Adresse eines Gründers im Beitrag.`,
        },
        {
          type: "p",
          text: `Weitere Orte, an denen Startups Stellen ausschreiben, findest du in [Startup-Jobs finden](${blogPath("how-to-find-startup-jobs")}).`,
        },
      ],
    },
    {
      id: "the-application",
      title: "Mach es leicht, zu deiner Bewerbung Ja zu sagen",
      blocks: [
        {
          type: "p",
          text: `Viele YC-Firmen nehmen Bewerbungen über eigene Jobseiten auf Bewerbersoftware an; Otto listet ihre offenen Stellen auf einer Seite mit [Jobs bei Y-Combinator-Startups](${startupFacetPath("yc")}). Halte deinen Lebenslauf kurz und auf die Rolle zugeschnitten, mit deinem besten Ergebnis oben in jeder Station. Ein Foto und persönliche Daten wie Geburtsdatum lässt du bei YC-Firmen besser weg, denn dort ist das nicht üblich.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge die Stellenanzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein und sieh, welche Fähigkeiten die Anzeige nennt und welche dein Lebenslauf zeigt.",
        },
        {
          type: "p",
          text: `Mit ${PLANS.pro.name} füllt Otto für Chrome Bewerbungsformulare von Greenhouse, Lever, Ashby und Workday mit deinem Lebenslauf und deinen gespeicherten Antworten aus; du prüfst jede Antwort und klickst selbst auf Absenden. Siehe [Preise](/pricing). Willst du zuerst deine Datei prüfen? Der kostenlose [Lebenslauf-Check](${SEO_PATHS.resumeChecker}) zeigt, was Bewerbersoftware daraus liest.`,
        },
      ],
    },
    {
      id: "before-you-say-yes",
      title: "Bevor du zusagst",
      blocks: [
        {
          type: "p",
          text: `Der Name YC sagt, dass eine Firma in ein selektives Programm aufgenommen wurde; er sagt nicht, wie viel Geld noch da ist oder wie deine Beteiligung funktioniert. Frag nach Runway, der letzten Runde, dem Team und den Bedingungen der Beteiligung, bevor du annimmst. Unsere [Fragen an ein Startup, bevor du einsteigst](${blogPath("questions-to-ask-a-startup-before-joining")}) decken sie ab, und [Startup oder Konzern](${blogPath("startup-vs-big-company")}) hilft, wenn du Angebote von beiden abwägst.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Wie bewerbe ich mich bei YC-Startups?",
      answer:
        "Leg ein Profil auf YCs Work at a Startup an. Dort bewirbst du dich auf Stellen bei YC-Firmen und lässt dich von Gründern kontaktieren. Du kannst dich auch auf der Karriereseite jeder Firma und über die Hacker-News-Threads bewerben.",
    },
    {
      question: "Stellen YC-Startups Leute ohne Startup-Erfahrung ein?",
      answer:
        "Ja. Entscheidend sind Belege, dass du die Arbeit mit wenig Anleitung schaffst und dass man gut mit dir arbeiten kann. Zeig Dinge, die du selbst gebaut, verkauft oder geleitet hast, und warum dich ihr Problem interessiert.",
    },
    {
      question: "Ist Work at a Startup für Jobsuchende kostenlos?",
      answer:
        "Auf YCs Jobseiten haben wir keine Gebühr für Jobsuchende gefunden; du meldest dich mit einem YC-Konto an und bewirbst dich. Prüf die aktuellen Bedingungen auf der Seite selbst.",
    },
    {
      question: "Soll ich einem YC-Gründer direkt schreiben?",
      answer:
        "Ja, kurz. Zeig, dass du das Produkt genutzt hast, nenne eine Tatsache, die belegt, dass du helfen kannst, und bitte um ein kurzes Gespräch. Bewirb dich dann auch auf dem normalen Weg, damit deine Bewerbung vorliegt.",
    },
    {
      question: "Unterstützen YC-Startups beim Visum?",
      answer:
        "Manche ja, manche nein; das hängt von Firma und Rolle ab. Viele YC-Firmen sitzen in den USA, also schreib in dein Profil, ob du ein Visum brauchst, und frag früh im ersten Gespräch danach.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [
    "how-to-find-startup-jobs",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
