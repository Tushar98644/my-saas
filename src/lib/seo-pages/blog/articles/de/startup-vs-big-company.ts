import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const CARTA_OPTIONS = "https://carta.com/learn/equity/stock-options/";
const CARTA_EXERCISE =
  "https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/";
const IRS_427 = "https://www.irs.gov/taxtopics/tc427";

const article: BlogArticle = {
  slug: "startup-vs-big-company",
  title: "Startup oder Konzern: Welcher Job passt zu dir?",
  crumb: "Startup oder Konzern",
  description:
    "Startup oder Konzern? Vergleiche Gehalt, Beteiligung, Lernen, Risiko und Tempo, versteh die Grundlagen von Optionen und entscheide mit sechs klaren Fragen.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Ein Konzern bietet meist sicheres Gehalt, Zusatzleistungen und Struktur und lässt dir dafür etwas weniger Freiheit. Ein Startup bietet meist mehr Verantwortung, mehr Tempo und eine Beteiligung, die eines Tages etwas wert sein kann oder auch nicht, und dafür weniger Sicherheit. Keins ist besser; was passt, hängt von deinen Finanzen, deiner Risikobereitschaft und dem ab, was du als Nächstes lernen willst.",
  top: {
    kind: "checklist",
    title: "Sechs Fragen für deine Entscheidung",
    intro:
      "Beantworte sie ehrlich. Wenn die meisten Antworten in eine Richtung gehen, ist das deine Richtung; die Tabelle unten zeigt, warum.",
    items: [
      "Könnte ich meine Rechnungen mehrere Monate lang zahlen, wenn dieser Job plötzlich endet?",
      "Will ich schnell viele Dinge lernen oder mit guten Mentoren tief in eines einsteigen?",
      "Komme ich mit unklaren Prioritäten zurecht, die sich jeden Monat ändern?",
      "Würde ich jetzt weniger Gehalt für eine Beteiligung nehmen, die vielleicht nichts wert ist?",
      "Will ich einen bekannten Namen im Lebenslauf oder eine Geschichte darüber, was ich aufgebaut habe?",
      "Brauche ich ein Visum, feste Arbeitszeiten oder Leistungen, die eine kleine Firma vielleicht nicht bietet?",
    ],
  },
  sections: [
    {
      id: "side-by-side",
      title: "Startup und Konzern im direkten Vergleich",
      blocks: [
        {
          type: "table",
          caption: "Wie sich beide meist unterscheiden (jede Firma ist anders)",
          head: ["", "Startup", "Konzern"],
          rows: [
            [
              "Gehalt",
              "In frühen Phasen oft niedriger; näher am Markt, wenn die Firma wächst",
              "Meist stabil, mit festen Gehaltsbändern oder Tarif und regelmäßigen Erhöhungen",
            ],
            [
              "Beteiligung",
              "Optionen sind üblich, in Deutschland oft virtuell (VSOP); nur etwas wert, wenn die Firma verkauft wird oder an die Börse geht",
              "Manchmal Aktien eines börsennotierten Unternehmens, die du nach dem Vesting verkaufen kannst",
            ],
            [
              "Zusatzleistungen",
              "Sehr unterschiedlich; in der frühesten Phase oft nur das Nötigste",
              "Meist umfangreicher, mit festen Regeln",
            ],
            [
              "Aufgaben",
              "Breit: Du übernimmst Teile mehrerer Jobs",
              "Enger und tiefer, mit klarer Stellenbeschreibung",
            ],
            [
              "Lernen",
              "Schnell und selbst beigebracht, durch Tun",
              "Strukturiert, mit Schulungen und Mentoren",
            ],
            ["Tempo", "Schnell; Pläne ändern sich oft", "Langsamer; mehr Prozesse und Freigaben"],
            [
              "Risiko",
              "Der Firma kann das Geld ausgehen, oder sie ändert die Richtung",
              "Auch hier gibt es Stellenabbau, aber die Firma selbst verschwindet selten",
            ],
            [
              "Signal im Lebenslauf",
              "Was du aufgebaut und verantwortet hast",
              "Ein bekannter Name und eine klare Ebene",
            ],
          ],
        },
        {
          type: "p",
          text: "Die Größe ist nicht alles. Eine gute Führungskraft und ein gutes Team zählen in beiden Fällen meist mehr als die Art der Firma.",
        },
      ],
    },
    {
      id: "pay-and-equity",
      title: "Gehalt und Beteiligung: die Grundlagen, einfach erklärt",
      blocks: [
        {
          type: "note",
          text: "Das sind allgemeine Informationen, keine Finanz- oder Steuerberatung. Die Bedingungen unterscheiden sich je nach Firma und Land; lies deine eigenen Unterlagen und sprich mit einer Steuerberaterin oder einem Steuerberater, bevor du dich entscheidest.",
        },
        {
          type: "ul",
          items: [
            "**Aktienoptionen** geben dir das Recht, später Anteile der Firma zu einem festen Preis zu kaufen, dem **Ausübungspreis** (Strike Price). Du zahlst diesen Preis, wenn du sie **ausübst**.",
            `**Vesting** heißt, dass du die Optionen nach und nach erwirbst. Üblich sind vier Jahre mit einem **Cliff von einem Jahr**: Bis zum ersten Jahrestag wird nichts gevestet, danach der Rest in regelmäßigen Schritten ([Carta](${CARTA_OPTIONS})).`,
            `**Die Ausübungsfrist** ist die Zeit, die du nach deinem Ausscheiden hast, um gevestete Optionen zu kaufen. Laut Carta sind es oft 90 Tage, danach verfallen nicht ausgeübte Optionen ([Carta](${CARTA_EXERCISE})).`,
            `**Steuern** hängen von der Art ab. In den USA unterscheidet die Steuerbehörde IRS zwischen Incentive Stock Options (ISOs) und nonstatutory Options, und je nach Art fällt Steuer bei Erhalt, Ausübung oder Verkauf an ([IRS](${IRS_427})). In Deutschland gelten andere Regeln, und virtuelle Optionen werden meist erst bei der Auszahlung als Lohn versteuert.`,
            "**Verwässerung:** Wenn ein Startup neues Geld einsammelt, gibt es neue Anteile aus. Jeder bestehende Anteil ist dann ein kleineres Stück der Firma.",
          ],
        },
        {
          type: "p",
          text: "Der ehrliche Weg, Angebote zu vergleichen: Bewerte das Gehalt als Gehalt und die Beteiligung am Startup als möglichen Bonus, mit dem du nicht rechnen kannst. Wenn du den Startup-Job nur wegen der Beteiligung nehmen würdest, denk noch einmal nach.",
        },
      ],
    },
    {
      id: "learning",
      title: "Lernen: breit oder tief",
      blocks: [
        {
          type: "p",
          text: "Im Startup lernst du, indem du machst, was gerade nötig ist: die Entwicklerin, die auch mit Kunden spricht, der Marketer, der die Analytics einrichtet. Oft arbeitest du an Dingen, bevor du dich bereit fühlst. Das ist schnelles Lernen, aber vielleicht prüft niemand deine Arbeit genau.",
        },
        {
          type: "p",
          text: "Im Konzern lernst du einen Bereich gründlich, von Leuten, die ihn seit Jahren machen, mit Code-Reviews, Styleguides und Schulungen. Das ist langsamer, aber die Gewohnheiten, die du dir aneignest, nimmst du gut mit.",
        },
        {
          type: "p",
          text: "Am Anfang der Karriere schätzen viele die Betreuung in einer größeren Firma; andere wollen die Bandbreite eines Startups. Frag dich, welche Lücke in deinen Fähigkeiten du als Nächstes am liebsten schließen willst.",
        },
      ],
    },
    {
      id: "risk",
      title: "Risiko: was schiefgehen kann",
      blocks: [
        {
          type: "ul",
          items: [
            "**Im Startup:** Das Geld geht aus, das Produkt ändert die Richtung, oder deine Rolle fällt weg, wenn sich Prioritäten verschieben. Frag vor dem Einstieg, für wie viele Monate das Geld noch reicht (den Runway).",
            "**Im Konzern:** Stellenabbau, Umstrukturierungen und Einstellungsstopps, oft weit weg von deinem Team entschieden. Deine Arbeit wird vielleicht aus Gründen gestoppt, die du nie erfährst.",
          ],
        },
        {
          type: "p",
          text: `So oder so: Leg, wenn möglich, ein paar Monatsgehälter zurück und halte deinen Lebenslauf aktuell. Achte auch auf Probezeit und Kündigungsfrist im Vertrag. Welche Fragen dir zeigen, wie riskant ein Startup ist, steht in [Fragen an ein Startup, bevor du zusagst](${blogPath("questions-to-ask-a-startup-before-joining")}).`,
        },
      ],
    },
    {
      id: "pace-and-structure",
      title: "Tempo und Struktur",
      blocks: [
        {
          type: "p",
          text: "Startups sind schnell, weil sie es sein müssen: Eine Entscheidung, die im Konzern einen Monat voller Meetings braucht, dauert dort vielleicht einen Nachmittag. Der Preis ist weniger Klarheit: Prioritäten verschieben sich, Prozesse sind dünn, und oft entscheidest du selbst.",
        },
        {
          type: "p",
          text: "Konzerne haben mehr Struktur: klare Ebenen, feste Feedback-Zyklen, in vielen Teams feste Arbeitszeiten und jemanden, dessen Aufgabe es ist, dich weiterzubringen. Manche finden das beruhigend, andere langsam.",
        },
      ],
    },
    {
      id: "who-each-fits",
      title: "Wem was meist liegt",
      blocks: [
        {
          type: "table",
          caption: "Eine schnelle Einschätzung",
          head: ["Wähl ein Startup, wenn", "Wähl einen Konzern, wenn"],
          rows: [
            [
              "du Rücklagen hast und eine Weile mit unsicherem Einkommen leben kannst",
              "du ein sicheres Gehalt, volle Zusatzleistungen oder ein Visum brauchst",
            ],
            [
              "du am besten lernst, wenn du vieles gleichzeitig machst",
              "du tiefe Fachkenntnisse und Mentoren in einem Bereich willst",
            ],
            [
              "du früh einen ganzen Bereich verantworten willst",
              "du eine klare Ebene und einen Weg zur nächsten willst",
            ],
            [
              "du genau an dieses Produkt und dieses Team glaubst",
              "du für den nächsten Schritt einen bekannten Namen im Lebenslauf willst",
            ],
          ],
        },
        {
          type: "p",
          text: "Es gibt auch einen Mittelweg: Ein Startup in späterer Phase mit echtem Umsatz zahlt oft näher am Markt und ist trotzdem schnell. Auch der Mittelstand liegt oft dazwischen.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Nächste Schritte",
      blocks: [
        {
          type: "p",
          text: `Du tendierst zum Startup? Sieh dir die [neuesten Startup-Jobs](${SEO_PATHS.startupJobs}) an und lies dann, [wie du Startup-Jobs findest](${blogPath("how-to-find-startup-jobs")}) und [wie du einen Job bei einem YC-Startup bekommst](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Egal, wofür du dich entscheidest: Füge eine Stellenanzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein und sieh, welche Fähigkeiten der Anzeige dein Lebenslauf schon zeigt.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Ist es besser, im Startup oder im Konzern zu arbeiten?",
      answer:
        "Keins ist für alle besser. Ein Startup passt zu Menschen, die mit Risiko umgehen können und viel Verantwortung und Tempo wollen; ein Konzern zu Menschen, die sicheres Gehalt, Struktur und tiefe Fachkenntnisse wollen. Das konkrete Team und die Führungskraft zählen oft mehr als die Größe der Firma.",
    },
    {
      question: "Zahlen Startups weniger als Konzerne?",
      answer:
        "In frühen Phasen oft beim Gehalt, in späteren Phasen seltener. Startups bieten meist zusätzlich Optionen, die nur etwas wert sind, wenn die Firma verkauft wird oder an die Börse geht. Vergleiche also Gehalt mit Gehalt.",
    },
    {
      question: "Ist eine Startup-Beteiligung etwas wert?",
      answer:
        "Sie kann es sein, aber nur, wenn die Firma zu einem guten Preis verkauft wird oder an die Börse geht, und viele Startups schaffen das nie. Betrachte sie als möglichen Bonus, lies die Bedingungen zu Vesting und Ausübung und sprich vor dem Ausüben mit einer Steuerberatung.",
    },
    {
      question: "Sollte ich direkt nach dem Studium zu einem Startup gehen?",
      answer:
        "Dort kannst du schnell lernen, bekommst aber weniger Betreuung. Wenn du ein Startup mit erfahrenen Leuten in deinem Team findest, bekommst du etwas von beidem.",
    },
    {
      question: "Ist ein Job im Startup riskanter als im Konzern?",
      answer:
        "Meist ja, weil der Firma selbst das Geld ausgehen kann. Aber auch Konzerne bauen Stellen ab. Frag ein Startup vor dem Einstieg nach seinem Runway und der letzten Finanzierungsrunde.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "questions-to-ask-a-startup-before-joining",
    "how-to-find-startup-jobs",
    "how-to-get-a-job-at-a-yc-startup",
  ],
};

export default article;
