import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { blogPath } from "../../../paths";

const YC_PICK_STARTUP =
  "https://www.ycombinator.com/blog/how-to-pick-the-right-startup-to-work-for";
const SEC_FORM_D =
  "https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d";
const SEC_EDGAR = "https://www.sec.gov/edgar/search/";
const CARTA_OPTIONS = "https://carta.com/learn/equity/stock-options/";
const CARTA_EXERCISE =
  "https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/";
const IRS_427 = "https://www.irs.gov/taxtopics/tc427";

const article: BlogArticle = {
  slug: "questions-to-ask-a-startup-before-joining",
  title: "Fragen an ein Startup, bevor du zusagst",
  crumb: "Fragen an ein Startup",
  description:
    "Diese Fragen stellst du einem Startup, bevor du zusagst: Runway, Finanzierung, Team, deine Rolle und die Bedingungen deiner Beteiligung. Mit Checkliste.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Bevor du bei einem Startup anfängst, frag, wie lange das Geld reicht, wie es finanziert ist, mit wem du arbeitest, was deine Rolle wirklich ist und wie genau deine Beteiligung aussieht. Gute Gründer rechnen mit diesen Fragen und antworten klar. Kopier die Checkliste unten für die letzten Gespräche in deine Notizen.",
  top: {
    kind: "checklist",
    title: "Die Checkliste",
    intro:
      "Du brauchst nicht jede Antwort im ersten Gespräch. Stell die Fragen zu Geld und Rolle vor der letzten Runde und die Fragen zur Beteiligung, sobald du ein Angebot hast.",
    items: [
      "Wie viele Monate Runway habt ihr bei den heutigen Ausgaben?",
      "Wann habt ihr zuletzt Geld eingesammelt, wie viel und von wem? Wann plant ihr die nächste Runde?",
      "Habt ihr Umsatz? Wächst er, und mit wie vielen Kunden?",
      "Warum ist diese Stelle gerade jetzt offen, und was passiert, wenn es mit der Besetzung nicht klappt?",
      "An wen berichte ich, und mit wem arbeite ich jeden Tag?",
      "Woran misst ihr Erfolg in meinen ersten 90 Tagen und in meinem ersten Jahr?",
      "Wie viele Leute sind im letzten Jahr gegangen, und warum?",
      "Wie viele Optionen bekomme ich, und wie viele Anteile gibt es insgesamt?",
      "Wie hoch ist der Ausübungspreis (Strike Price), und wann war die letzte Bewertung?",
      "Wie sehen Vesting und Cliff aus, und wie lange kann ich nach meinem Ausscheiden noch ausüben?",
      "Was passiert mit meiner Beteiligung, wenn das Unternehmen verkauft wird?",
    ],
  },
  sections: [
    {
      id: "money",
      title: "Geld: Runway, Finanzierung und Umsatz",
      blocks: [
        {
          type: "p",
          text: `Runway ist die Zahl der Monate, bis einem Startup das Geld ausgeht. Ryan Choi von Y Combinator rät, nach Runway, Burn Rate (was das Unternehmen pro Monat kostet) und Plänen für die nächste Finanzierung zu fragen und ein Startup zu wählen, dessen Runway auch für schlechte Zeiten reicht ([Y Combinator](${YC_PICK_STARTUP})).`,
        },
        {
          type: "ul",
          items: [
            "**„Wie viele Monate Runway habt ihr?“** Eine klare Zahl ist ein gutes Zeichen. „Alles gut bei uns“ ist keine Antwort.",
            "**„Wann war die letzte Runde, und wann kommt die nächste?“** Wer gerade Geld eingesammelt hat, hat mehr Zeit; wer kurz vor einer Runde steht, hängt davon ab, dass sie gut läuft.",
            "**„Woher kommt der Umsatz?“** Wie viele Kunden, und ob ein einzelner Kunde den Großteil ausmacht.",
            "**„Was würdet ihr streichen, wenn die nächste Runde länger dauert?“** So erfährst du, wie die Gründer über Risiko denken.",
          ],
        },
        {
          type: "p",
          text: `Manches kannst du selbst prüfen. Viele US-Startups melden eine private Finanzierungsrunde mit dem öffentlichen Form D bei der SEC ([SEC](${SEC_FORM_D})), durchsuchbar in [EDGAR](${SEC_EDGAR}). Bei deutschen Startups, meist einer GmbH, findest du die Gesellschafterliste im Handelsregister.`,
        },
      ],
    },
    {
      id: "team",
      title: "Team: die Gründer und deine Kollegen",
      blocks: [
        {
          type: "ul",
          items: [
            "**„Wie habt ihr Gründer euch kennengelernt, und wie trefft ihr Entscheidungen?“**",
            "**„Warum ist diese Stelle offen?“** Neue Rolle, Nachbesetzung oder eine Lücke, die bisher jemand anders mit abgedeckt hat.",
            "**„Wer ist im letzten Jahr gegangen, und warum?“** Etwas Fluktuation ist normal, ein Muster nicht.",
            "**„Kann ich mit jemandem sprechen, der auf meiner Ebene arbeiten würde?“** Ein gutes Startup sagt Ja.",
          ],
        },
        {
          type: "p",
          text: `Ryan Choi rät, Gründer an der Qualität ihrer Antworten zu messen: Achte auf Antworten, die „durchdacht und ausgewogen“ sind und Vor- wie Nachteile nennen ([Y Combinator](${YC_PICK_STARTUP})).`,
        },
      ],
    },
    {
      id: "role",
      title: "Deine Rolle: was du wirklich tun wirst",
      blocks: [
        {
          type: "ul",
          items: [
            "**„Woran arbeite ich in meinem ersten Monat?“** Eine konkrete Antwort zeigt, dass sie über die Stelle nachgedacht haben.",
            "**„Woran messt ihr Erfolg nach 90 Tagen und nach einem Jahr?“** Daran wirst du gemessen, also lass es dir genau beschreiben.",
            "**„Wofür bin ich allein verantwortlich, und was teile ich mir?“** In einer kleinen Firma übernimmst du mehrere Aufgaben. Wisse, welche.",
            "**„Wie werden Prioritäten gesetzt, und wie oft ändern sie sich?“**",
            "**„Wie sehen die Arbeitszeiten in einer normalen Woche aus, und in einer Launch-Woche?“**",
          ],
        },
      ],
    },
    {
      id: "equity",
      title: "Beteiligung: diese Bedingungen schriftlich",
      blocks: [
        {
          type: "note",
          text: "Das sind allgemeine Informationen, keine Finanz-, Rechts- oder Steuerberatung. Lies deine eigenen Unterlagen und sprich mit einer Steuerberaterin oder einem Steuerberater, bevor du etwas ausübst.",
        },
        {
          type: "p",
          text: "Viele deutsche Startups vergeben keine echten Anteile, sondern virtuelle Optionen (VSOP), die meist nur bei einem Verkauf oder Börsengang Geld bringen. Frag deshalb zuerst, ob es echte oder virtuelle Anteile sind. Die Fragen unten folgen dem US-Modell mit echten Optionen; die meisten passen auf beide.",
        },
        {
          type: "table",
          caption: "Fragen zur Beteiligung und warum sie zählen",
          head: ["Frag", "Warum es zählt"],
          rows: [
            [
              "Wie viele Optionen, und wie viele Anteile gibt es insgesamt (voll verwässert)?",
              "Die Zahl deiner Optionen allein sagt nichts; erst beide Zahlen zeigen, welches Stück der Firma dir gehören würde.",
            ],
            [
              "Wie hoch ist der Ausübungspreis, und wann war die letzte 409A-Bewertung?",
              "Der Ausübungspreis ist, was du pro Anteil zahlen würdest. Bei privaten US-Firmen liegt er auf oder über dem Marktwert aus einer 409A-Bewertung.",
            ],
            [
              "Wie sehen Vesting und Cliff aus?",
              "Üblich sind vier Jahre mit einem Cliff von einem Jahr: Wer vor dem ersten Jahrestag geht, bekommt nichts.",
            ],
            [
              "Wie lange kann ich nach meinem Ausscheiden ausüben?",
              "Laut Carta sind es oft 90 Tage, danach verfallen nicht ausgeübte Optionen. Manche Firmen geben mehr Zeit.",
            ],
            [
              "Sind es ISOs oder nonstatutory Options?",
              "Die US-Steuerbehörde IRS besteuert beide Arten unterschiedlich, auch beim Zeitpunkt der Steuer.",
            ],
            [
              "Was passiert, wenn die Firma verkauft wird?",
              "Manche Zusagen beschleunigen das Vesting bei einem Verkauf (Acceleration); viele nicht.",
            ],
            [
              "Kann ich vorzeitig ausüben (Early Exercise)?",
              "Manche Firmen lassen dich Anteile kaufen, bevor sie gevestet sind, was die Besteuerung ändern kann.",
            ],
          ],
        },
        {
          type: "p",
          text: `Quellen: [Carta zu Aktienoptionen](${CARTA_OPTIONS}), [Carta zur Ausübungsfrist](${CARTA_EXERCISE}), [IRS Topic 427](${IRS_427}).`,
        },
        {
          type: "p",
          text: "Frag auch, wie viel Geld die Investoren bei einem Verkauf zuerst zurückbekommen. Investoren halten meist Vorzugsanteile, die vor den Stammanteilen der Mitarbeiter bedient werden. Ein Verkaufspreis, der groß klingt, kann für Stammanteile also wenig übrig lassen.",
        },
      ],
    },
    {
      id: "how-to-ask",
      title: "Wie und wann du fragst",
      blocks: [
        {
          type: "ol",
          items: [
            "**Erste Gespräche:** Frag nach Rolle und Team. Das zeigt Interesse an der Arbeit.",
            "**Vor der letzten Runde:** Frag nach Runway, Finanzierung und Umsatz. Das ist an diesem Punkt normal.",
            "**Nach dem Angebot:** Stell jede Frage zur Beteiligung und bitte um die Antworten schriftlich. Jetzt ist deine Verhandlungsposition am stärksten.",
            "**Schreib alles auf.** Bewahr die Antworten beim Angebot auf, damit du zwei Angebote fair vergleichen kannst.",
          ],
        },
        {
          type: "example",
          title: "Nach dem Runway fragen, ohne nervös zu wirken",
          context: "Erfunden; gesagt in einem letzten Gespräch",
          text: "Die Rolle reizt mich sehr, und ich möchte mit offenen Augen einsteigen. Wie viele Monate Runway habt ihr bei den heutigen Ausgaben, und wie sieht der Plan für die nächste Runde aus?",
          why: "Die Frage klingt nach Engagement, nicht nach Zweifel, und fragt in einem Zug nach einer Zahl und einem Plan.",
        },
      ],
    },
    {
      id: "red-flags",
      title: "Warnsignale",
      blocks: [
        {
          type: "ul",
          items: [
            "Die Gründer nennen keine Runway-Zahl, nicht einmal ungefähr.",
            "Sie nennen dir die Zahl deiner Optionen, aber nicht die Gesamtzahl der Anteile, oder sagen, der Ausübungspreis sei „nicht so wichtig“.",
            "Kein schriftliches Angebot, oder Druck, innerhalb eines Tages zuzusagen.",
            "Niemand kann beschreiben, woran du im ersten Monat arbeiten würdest.",
            "Mehrere Leute in deiner Rolle sind im letzten Jahr gegangen.",
            "Die Antworten ändern sich, je nachdem, wen du fragst.",
          ],
        },
        {
          type: "p",
          text: "Ein einzelnes Warnsignal ist nicht immer ein K.-o.-Kriterium. Sprich es direkt an; wie sie antworten, verrät dir viel.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Nächste Schritte",
      blocks: [
        {
          type: "p",
          text: `Du bist noch unsicher, ob ein Startup überhaupt zu dir passt? Lies [Startup oder Konzern](${blogPath("startup-vs-big-company")}). Du suchst noch das richtige? Sieh dir an, [wie du Startup-Jobs findest](${blogPath("how-to-find-startup-jobs")}) und [wie du einen Job bei einem YC-Startup bekommst](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "scamCheck",
          text: "Ein Angebot von einem Startup, von dem du nie gehört hast, nur per Chat, und früh wird nach Geld oder Bankdaten gefragt? Füge die Nachricht in den kostenlosen Check für Fake-Jobs ein, bevor du antwortest.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Ist es unhöflich, ein Startup nach seinem Runway zu fragen?",
      answer:
        "Nein. Investoren stellen Gründern diese Frage ständig, und gute Gründer erwarten sie auch von Bewerbern. Stell sie vor der letzten Runde und sag dazu, dass du mit offenen Augen einsteigen willst.",
    },
    {
      question: "Welche Fragen zur Beteiligung sollte ich vor der Zusage stellen?",
      answer:
        "Ob es echte oder virtuelle Anteile sind, wie viele Optionen und wie viele Anteile es insgesamt gibt, Ausübungspreis und letzte Bewertung, Vesting und Cliff, wie lange du nach dem Ausscheiden ausüben kannst, welche Art von Optionen es sind und was bei einem Verkauf passiert.",
    },
    {
      question: "Wie finde ich heraus, was meine Startup-Beteiligung wert ist?",
      answer:
        "Teil deine Optionen durch die Gesamtzahl der voll verwässerten Anteile, dann siehst du dein Stück. Wert hat es aber nur, wenn die Firma zu einem guten Preis verkauft wird oder an die Börse geht. Betrachte es als möglichen Bonus, nicht als Gehalt.",
    },
    {
      question: "Wie viel Runway sollte ein Startup haben, zu dem ich wechsle?",
      answer:
        "Es gibt keine feste Zahl. Y Combinator rät, auf genug Runway zu achten, um schlechte Zeiten zu überstehen und die nächste Runde einzusammeln. Frag nach der Zahl und nach dem Plan, falls die nächste Runde länger dauert.",
    },
    {
      question: "Sollte ich diese Fragen schon im ersten Vorstellungsgespräch stellen?",
      answer:
        "Frag früh nach Rolle und Team. Heb dir Runway und Finanzierung für spätere Runden auf und die Beteiligung für die Zeit nach dem Angebot, wenn deine Verhandlungsposition am stärksten ist.",
    },
  ],
  tools: ["scamCheck", "jobMatch"],
  related: [
    "startup-vs-big-company",
    "how-to-get-a-job-at-a-yc-startup",
    "how-to-find-startup-jobs",
  ],
};

export default article;
