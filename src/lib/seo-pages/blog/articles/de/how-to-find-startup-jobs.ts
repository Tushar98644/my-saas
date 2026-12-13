import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const GOOGLE_SITE_OPERATOR =
  "https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site";
const YC_JOBS = "https://www.ycombinator.com/jobs";
const YC_DIRECTORY = "https://www.ycombinator.com/blog/the-yc-directory";
const HN_FAQ = "https://news.ycombinator.com/newsfaq.html";
const HN_WHOISHIRING = "https://news.ycombinator.com/submitted?id=whoishiring";
const HN_JOBS = "https://news.ycombinator.com/jobs";
const A16Z_JOBS = "https://jobs.a16z.com/jobs";
const WELLFOUND = "https://wellfound.com";
const BUILT_IN = "https://builtin.com";
const SEC_FORM_D =
  "https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d";
const SEC_EDGAR = "https://www.sec.gov/edgar/search/";
const YC_FIRST_ENGINEER = "https://www.ycombinator.com/blog/how-to-hire-your-first-engineer";

const article: BlogArticle = {
  slug: "how-to-find-startup-jobs",
  title: "Startup-Jobs finden: 7 Quellen jenseits von LinkedIn",
  crumb: "Startup-Jobs finden",
  description:
    "Wo Startups Stellen ausschreiben: eigene Jobseiten auf Ashby, Greenhouse und Lever, YCs Work at a Startup, Hacker News, Investoren. Und die Prüfung.",
  topic: "Startups",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Startups schreiben eine Stelle oft zuerst auf ihrer eigenen Karriereseite aus, und viele bezahlen nie dafür, sie anderswo zu listen. Um sie zu finden, durchsuchst du die Bewerbersoftware, die sie nutzen (Ashby, Greenhouse, Lever), YCs Work at a Startup, den monatlichen Hacker-News-Thread und die Jobbörsen von Investoren, und filterst vor der Bewerbung nach Phase.",
  top: {
    kind: "checklist",
    title: "Sieben Orte, an denen Startups Stellen ausschreiben",
    intro:
      "Arbeite die Liste von oben nach unten ab. Die ersten beiden decken die meisten Startups ab; der Rest findet die, die nie auf den großen Jobbörsen landen.",
    items: [
      "Ihre eigenen Jobseiten auf Ashby, Greenhouse und Lever, gefunden mit einer site:-Suche bei Google",
      "YCs Work at a Startup, für Stellen bei Firmen, die Y Combinator finanziert hat",
      "Der Hacker-News-Thread „Who is hiring?“, am ersten Werktag jedes Monats",
      "Jobbörsen von Investoren, auf denen Wagniskapitalgeber Stellen ihrer Portfolio-Firmen listen",
      "Jobbörsen mit Startup-Fokus wie Wellfound und Built In",
      "Finanzierungsnews und SEC-Form-D-Meldungen, für Firmen, die gerade Geld eingesammelt haben",
      "Gründer und frühe Mitarbeitende selbst, mit einer kurzen, direkten Nachricht",
    ],
  },
  sections: [
    {
      id: "their-own-job-boards",
      title: "1. Durchsuche die eigenen Jobseiten der Startups",
      blocks: [
        {
          type: "p",
          text: `Die meisten wagniskapitalfinanzierten Startups betreiben ihre Karriereseite auf Bewerbersoftware, und die Stellenseiten liegen unter der Adresse dieser Software. Diese Adressen kannst du mit Googles site:-Operator direkt durchsuchen, der Suchergebnisse aus einer bestimmten Domain, URL oder einem URL-Präfix liefert ([Google Search Central](${GOOGLE_SITE_OPERATOR})).`,
        },
        {
          type: "table",
          caption: "Wo die Stellenseiten von Startups liegen, und eine Suche zum Ausprobieren",
          head: ["Bewerbersoftware", "Stellenseiten liegen unter", "Beispielsuche"],
          rows: [
            ["Ashby", "jobs.ashbyhq.com", "site:jobs.ashbyhq.com „founding engineer“ Berlin"],
            [
              "Greenhouse",
              "job-boards.greenhouse.io",
              "site:job-boards.greenhouse.io „product designer“ remote",
            ],
            ["Lever", "jobs.lever.co", "site:jobs.lever.co „account executive“ „Series A“"],
          ],
        },
        {
          type: "p",
          text: "Ergänze eine Stadt, „remote“ oder ein Wort zur Phase, um einzugrenzen. Viele Startups schreiben auch in Deutschland auf Englisch aus, also such ruhig mit englischen Jobtiteln. Die Treffer kommen direkt von der Seite des Unternehmens, sind also aktuell, und du bewirbst dich im System des Unternehmens, nicht über eine Kopie.",
        },
        {
          type: "p",
          text: `Dort sieht auch Otto nach: Es liest offene Stellen von den Karriereseiten der Arbeitgeber, listet die von Startups auf seiner Seite für [Startup-Jobs](${SEO_PATHS.startupJobs}) nach Rolle, Stadt und remote und sortiert sie nach deinem Lebenslauf. Ein kostenloses Konto zeigt deine ${FREE_JOB_MATCHES} besten Treffer, ${PLANS.pro.name} zeigt alle. Mit ${PLANS.pro.name} füllt Otto für Chrome Bewerbungsformulare von Greenhouse, Lever, Ashby und Workday mit deinem Lebenslauf und deinen gespeicherten Antworten aus, und auf Absenden klickst du selbst. Siehe [Preise](/pricing).`,
        },
        {
          type: "p",
          text: `Welche Unternehmen gerade offene Stellen haben, siehst du auf Ottos [Firmenseiten](${SEO_PATHS.companies}): Jede listet die aktuellen Stellen, gelesen von der eigenen Karriereseite des Unternehmens.`,
        },
      ],
    },
    {
      id: "yc-work-at-a-startup",
      title: "2. YCs Work at a Startup",
      blocks: [
        {
          type: "p",
          text: `Y Combinator betreibt eine eigene Jobbörse für die Firmen, die es finanziert hat. YC sagt, du kannst dich mit einem einzigen Profil auf Tausende Startup-Jobs bewerben und YC-Gründer dich kontaktieren lassen oder Firmen privat durchstöbern ([Y Combinator](${YC_JOBS})). Die Rollen gehen weit über Engineering hinaus: Design, Produkt, Vertrieb, Marketing, Support, Operations, Recruiting und Wissenschaft.`,
        },
        {
          type: "p",
          text: `YCs öffentliches Firmenverzeichnis hat außerdem einen Filter für Firmen, die einstellen ([YC-Blog](${YC_DIRECTORY})). Praktisch, um erst eine Firma zu finden und dann ihre Stellen zu prüfen.`,
        },
        {
          type: "p",
          text: `Wie YC-Firmen einstellen und wie du auffällst, liest du in [So bekommst du einen Job bei einem YC-Startup](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
      ],
    },
    {
      id: "hacker-news-who-is-hiring",
      title: "3. Der Hacker-News-Thread „Who is hiring?“",
      blocks: [
        {
          type: "p",
          text: `Am ersten Werktag jedes Monats eröffnet ein Konto namens whoishiring einen Thread „Ask HN: Who is hiring?“, und Firmen antworten mit je einem Beitrag ([Hacker-News-FAQ](${HN_FAQ})). Die Regeln verlangen, dass nur Leute aus dem einstellenden Unternehmen posten, keine Personalvermittler oder Jobbörsen, und dass jeder Beitrag den Ort nennt, mit REMOTE oder ONSITE.`,
        },
        {
          type: "ul",
          items: [
            `Den neuesten Thread findest du im [Profil whoishiring](${HN_WHOISHIRING}).`,
            "Nutze die Suche deines Browsers (Strg+F oder Cmd+F) für deine Rolle und für REMOTE, deine Stadt oder Germany.",
            "Viele Beiträge nennen die E-Mail-Adresse eines Gründers oder Engineers. Schreib direkt und kurz, auf Englisch, und erwähne den Thread.",
            `Hacker News zeigt auf seiner [Jobseite](${HN_JOBS}) außerdem Stellenanzeigen von Startups, die YC finanziert hat.`,
          ],
        },
      ],
    },
    {
      id: "investor-job-boards",
      title: "4. Jobbörsen von Investoren",
      blocks: [
        {
          type: "p",
          text: `Viele Wagniskapitalgeber betreiben eine Jobbörse für die Firmen, in die sie investiert haben. Die von Andreessen Horowitz etwa listet Stellen aus dem ganzen Portfolio ([a16z jobs](${A16Z_JOBS})). Such nach „[Name des Investors] portfolio jobs“ für Investoren, die du kennst, auch für europäische Fonds.`,
        },
        {
          type: "p",
          text: "Diese Jobbörsen haben einen eingebauten Filter: Du weißt schon, wer das Unternehmen finanziert. So lässt sich leichter einschätzen, in welcher Phase es ist und wie lange die letzte Finanzierung her ist.",
        },
      ],
    },
    {
      id: "startup-job-boards",
      title: "5. Jobbörsen mit Startup-Fokus",
      blocks: [
        {
          type: "p",
          text: `Jobbörsen mit Startup-Fokus wie [Wellfound](${WELLFOUND}) (früher AngelList Talent) und [Built In](${BUILT_IN}) bündeln Anzeigen vieler junger Firmen an einem Ort. Gut, um eine Stadt oder eine Rolle zu durchstöbern. Öffne vor der Bewerbung die Karriereseite des Unternehmens und prüf, ob die Stelle dort noch steht.`,
        },
      ],
    },
    {
      id: "follow-the-funding",
      title: "6. Folge dem Geld",
      blocks: [
        {
          type: "p",
          text: "Ein Startup, das gerade Geld eingesammelt hat, stellt oft als Nächstes ein, manchmal bevor die Stellen ausgeschrieben sind. Zwei Wege, eines zu erkennen:",
        },
        {
          type: "ul",
          items: [
            "**Finanzierungsnews:** Tech-Nachrichtenseiten und Mitteilungen von Investoren nennen das Unternehmen, die Runde und die Investoren.",
            `**SEC Form D (USA):** Viele US-Firmen reichen innerhalb von 15 Tagen nach dem ersten Verkauf von Anteilen in einer privaten Runde eine Form-D-Meldung ein, und die Meldungen sind öffentlich ([SEC](${SEC_FORM_D})). Such einen Firmennamen in [EDGAR](${SEC_EDGAR}), um zu sehen, wann zuletzt gemeldet wurde. Nicht jede Runde taucht dort auf, und für deutsche Startups gibt es diese Meldung nicht; dort helfen Tech-Presse und Mitteilungen der Investoren.`,
          ],
        },
        {
          type: "p",
          text: `Ottos kostenlose Seite [Hiring-Signale](${SEO_PATHS.hiringSignals}) zeigt, welche Firmen in den letzten Wochen Stellen für eine Rolle oder Fähigkeit ausgeschrieben haben, gezählt von den Karriereseiten der Arbeitgeber.`,
        },
      ],
    },
    {
      id: "reach-people-directly",
      title: "7. Sprich Gründer und frühe Mitarbeitende direkt an",
      blocks: [
        {
          type: "p",
          text: `In einem kleinen Startup liest oft ein Gründer die Bewerbungen. Harj Taggar von YC nennt persönliche Netzwerke die mit Abstand wichtigste Quelle für die ersten Einstellungen eines Startups ([Y Combinator](${YC_FIRST_ENGINEER})). Ein Netzwerk kannst du nicht vortäuschen, aber du kannst Teil davon werden: Eine kurze, konkrete Nachricht an einen Gründer über sein Produkt bringt dich hinein.`,
        },
        {
          type: "example",
          title: "Eine Nachricht an eine Gründerin",
          context:
            "Erfunden; geschickt, nachdem die Person das Produkt genutzt hat, im unter Startups üblichen Du",
          text: "Hallo Maya, ich nutze Ledgerly seit zwei Monaten für die Rechnungen unserer Bäckerei, und die Einrichtung der Bankanbindung war die einfachste, die ich kenne. Ich leite seit vier Jahren den Customer Success bei einem Zahlungsanbieter und habe gesehen, dass ihr eure erste Person für den Support sucht. Hättest du Zeit für ein Gespräch von 15 Minuten? Danke und viele Grüße, Jonas",
          why: "Sie zeigt echtes Interesse am Produkt, nennt eine relevante Tatsache über den Absender und bittet um etwas Kleines.",
        },
      ],
    },
    {
      id: "filter-by-stage",
      title: "Filtere vor der Bewerbung nach Phase",
      blocks: [
        {
          type: "p",
          text: "„Startup“ umfasst eine Firma mit drei Leuten genauso wie eine kurz vor dem Börsengang. Entscheide, welche Phase zu dir passt, und prüf sie, bevor du Zeit in eine Bewerbung steckst.",
        },
        {
          type: "table",
          caption: "Startup-Phasen in einfachen Worten",
          head: ["Phase", "Wie es meist aussieht", "Passt, wenn du willst"],
          rows: [
            [
              "Pre-Seed und Seed",
              "Gründer und ein kleines Team, das Produkt ändert sich noch, Geld von frühen Investoren",
              "Die breiteste Rolle und das größte Risiko",
            ],
            [
              "Series A",
              "Ein Produkt, für das einige Kunden zahlen, die ersten echten Teams entstehen",
              "Verantwortung für einen Bereich, mit etwas mehr Stabilität",
            ],
            [
              "Series B und später",
              "Schnelles Wachstum, mehr Führungskräfte und Prozesse, größere Teams",
              "Startup-Tempo mit klareren Rollen und Gehältern",
            ],
          ],
        },
        {
          type: "p",
          text: "Die Phase findest du in Finanzierungsnews, auf Jobbörsen von Investoren, in den Mitteilungen des Unternehmens oder indem du fragst. Runden sind sehr unterschiedlich groß, nimm die Bezeichnungen also als grobe Orientierung.",
        },
      ],
    },
    {
      id: "judge-the-startup",
      title: "Ein Startup in zehn Minuten einschätzen",
      blocks: [
        {
          type: "ul",
          items: [
            "**Ist das Produkt live?** Registrier dich oder sieh dir eine Demo an. Nutzt es jemand?",
            "**Wer hat investiert, und wann?** Eine aktuelle Runde mit bekannten Investoren ist ein besseres Zeichen als eine von vor drei Jahren.",
            "**Wächst das Team?** Sieh dir die Leute des Unternehmens bei LinkedIn an und wie lange sie bleiben.",
            "**Wer sind die Gründer?** Haben sie schon an diesem Problem gearbeitet?",
            "**Ist die Stellenanzeige konkret?** Ein klares erstes Projekt schlägt eine Liste aller denkbaren Fähigkeiten.",
          ],
        },
        {
          type: "p",
          text: `Für das Vorstellungsgespräch nimm unsere [Fragen an ein Startup, bevor du einsteigst](${blogPath("questions-to-ask-a-startup-before-joining")}). Du überlegst noch, ob ein Startup überhaupt das Richtige für dich ist? Lies [Startup oder Konzern](${blogPath("startup-vs-big-company")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Wo schreiben Startups ihre Stellen aus?",
      answer:
        "Vor allem auf ihrer eigenen Karriereseite, die meist auf Bewerbersoftware wie Ashby, Greenhouse oder Lever läuft. Viele posten auch auf YCs Work at a Startup (wenn YC sie finanziert hat), im Hacker-News-Thread „Who is hiring?“, auf den Jobbörsen ihrer Investoren und auf Jobbörsen mit Startup-Fokus.",
    },
    {
      question: "Wie finde ich Remote-Jobs bei Startups?",
      answer:
        "Ergänze „remote“ in einer site:-Suche auf jobs.ashbyhq.com, job-boards.greenhouse.io oder jobs.lever.co, such im Hacker-News-Thread nach REMOTE und stöbere im Remote-Bereich von YCs Jobbörse. Prüf, ob „remote“ auf ein Land beschränkt ist, etwa nur auf die USA.",
    },
    {
      question: "Werden Startup-Jobs auf LinkedIn ausgeschrieben?",
      answer:
        "Manche, aber viele junge Startups schreiben nur auf ihrer eigenen Karriereseite oder in Gründer-Netzwerken aus. Wer ihre Bewerbersoftware direkt durchsucht, findet Stellen, die nie auf LinkedIn landen.",
    },
    {
      question: "Wie erkenne ich, in welcher Phase ein Startup ist?",
      answer:
        "Such seine letzte Finanzierungsrunde in Nachrichten oder den Mitteilungen des Unternehmens, sieh auf Jobbörsen von Investoren nach, wer es finanziert, such bei einer US-Firma in SEC EDGAR nach einer Form-D-Meldung, oder frag den Recruiter direkt.",
    },
    {
      question: "Darf ich einem Startup-Gründer direkt eine E-Mail schreiben?",
      answer:
        "Ja, wenn sie kurz und konkret ist. Sag, was dir am Produkt gefällt, nenne eine Tatsache, die zeigt, dass du helfen kannst, und bitte um etwas Kleines. Kurze Nachrichten lassen sich leichter beantworten.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "scamCheck"],
  related: [
    "how-to-get-a-job-at-a-yc-startup",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
