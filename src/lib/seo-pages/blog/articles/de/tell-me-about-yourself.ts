import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS } from "../../../paths";

const article: BlogArticle = {
  slug: "tell-me-about-yourself",
  title: "„Erzählen Sie etwas über sich“: Antwort mit Vorlage",
  crumb: "Erzählen Sie etwas über sich",
  description:
    "So antwortest du auf „Erzählen Sie etwas über sich“: Vorlage aus Gegenwart, Vergangenheit und Zukunft, mit Beispielen für Einsteiger und Quereinsteiger.",
  topic: "Vorstellungsgespräch",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Sie ist oft die erste Frage im Vorstellungsgespräch und die, bei der man am leichtesten ins Plaudern gerät. Eine starke Antwort ist kurz: wer du beruflich heute bist, wie du dahin gekommen bist und warum du diese Stelle willst.",
  top: {
    kind: "template",
    title: "Die Vorlage: Gegenwart, Vergangenheit, Zukunft",
    intro:
      "Füll die Klammern mit deinen eigenen Fakten und sprich es dann laut. Ziel ist etwa eine Minute.",
    parts: [
      {
        label: "Gegenwart",
        hint: "Wo du heute stehst",
        text: "Ich bin [deine Rolle oder dein Fachgebiet] bei [Firma oder Art von Team], wo ich [deine Hauptaufgabe]. Zuletzt habe ich [ein Ergebnis oder Projekt, mit einer echten Zahl, wenn du eine hast].",
      },
      {
        label: "Vergangenheit",
        hint: "Wie du hierhergekommen bist",
        text: "Davor habe ich [früherer Job, Studium oder Ausbildung], wo ich [die Fähigkeit oder Erfahrung, die diese Stelle am meisten braucht]. Dort habe ich gelernt, [was dich das gelehrt hat, das hier zählt].",
      },
      {
        label: "Zukunft",
        hint: "Warum diese Stelle",
        text: "Jetzt suche ich [die Art von Stelle, die du willst], weil [dein echter Grund]. Diese Stelle ist mir aufgefallen, weil [etwas Konkretes aus der Stellenanzeige oder über die Firma], und ich würde [die Stärke, die dazu passt] mitbringen.",
      },
    ],
  },
  sections: [
    {
      id: "what-they-want",
      title: "Was dein Gegenüber hören will",
      blocks: [
        {
          type: "p",
          text: "Die Frage klingt völlig offen, aber niemand will deine Lebensgeschichte hören. Meist achtet dein Gegenüber auf drei Dinge:",
        },
        {
          type: "ul",
          items: [
            "**Eine kurze Zusammenfassung deines Werdegangs**, damit klar ist, nach welchen Teilen deiner Erfahrung als Nächstes gefragt wird.",
            "**Wie du kommunizierst**: ob du dich klar und knapp erklären kannst, ohne Notizen.",
            "**Warum du hier bist**: was du als Nächstes willst und ob das zu dieser Stelle passt.",
          ],
        },
        {
          type: "p",
          text: "Dieselbe Frage kommt in anderen Formen: „Stellen Sie sich bitte kurz vor“, „Führen Sie mich durch Ihren Lebenslauf“ oder „Erzählen Sie etwas zu Ihrem Werdegang“. In Deutschland heißt dieser Teil oft Selbstpräsentation. Die Vorlage passt für alle. In vielen Startups wird geduzt; dann lautet die Frage eben „Erzähl mal etwas über dich“.",
        },
      ],
    },
    {
      id: "how-to-fill-it-in",
      title: "So füllst du die Vorlage aus",
      blocks: [
        {
          type: "ol",
          items: [
            `**Fang bei der Stellenanzeige an.** Such dir die zwei oder drei Dinge heraus, die sie am meisten verlangt, und sorg dafür, dass deine Antwort mindestens eines davon berührt. Der kostenlose [Abgleich mit der Stelle](${SEO_PATHS.jobMatch}) zeigt, welche Fähigkeiten eine Anzeige nennt und welche dein Lebenslauf zeigt.`,
            "**Wähl einen Beleg.** Ein Projekt, ein Ergebnis oder einen Moment, der die wichtigste gesuchte Fähigkeit zeigt. Nimm eine echte Zahl, wenn du eine hast. Wenn nicht, beschreib den Umfang, etwa wer deine Arbeit genutzt hat oder mit wie vielen Leuten du gearbeitet hast.",
            "**Schreib es auf, dann kürze.** Lies es laut mit einer Stoppuhr. Wenn es deutlich länger als eine Minute dauert, kürze zuerst die Vergangenheit; dort lässt sich meist am leichtesten streichen.",
            "**Lern die Abschnitte, nicht die Wörter.** Merk dir die drei Teile und deinen Beleg und sag es jedes Mal mit eigenen Worten.",
            "**Hör bei dieser Stelle auf.** Schließ damit, warum du diese Stelle willst. So hat dein Gegenüber eine einfache nächste Frage.",
          ],
        },
        {
          type: "table",
          caption: "Was in jeden Teil gehört",
          head: ["Teil", "Was du sagst", "Länge"],
          rows: [
            [
              "Gegenwart",
              "Deine aktuelle Rolle oder dein Studium und ein jüngeres Ergebnis",
              "Zwei oder drei Sätze",
            ],
            [
              "Vergangenheit",
              "Die Erfahrung, die dich hierher geführt hat und zur Stelle passt",
              "Zwei oder drei Sätze",
            ],
            ["Zukunft", "Was du als Nächstes willst und warum diese Stelle", "Ein oder zwei Sätze"],
          ],
        },
        {
          type: "p",
          text: "**Neu im Berufsleben?** Deine Gegenwart kann dein Studium, deine Ausbildung, eine Abschlussarbeit, ein Praktikum oder ein Werkstudentenjob sein. **Quereinstieg?** Nutze die Vergangenheit, um die Fähigkeiten zu nennen, die du mitnimmst, und die Zukunft, um den Wechsel zu erklären.",
        },
      ],
    },
    {
      id: "examples",
      title: "Beispielantworten",
      blocks: [
        {
          type: "note",
          text: "Die Personen und Details in diesen Beispielen sind erfunden. Übernimm Aufbau und Ton und setz deine eigenen Fakten ein.",
        },
        {
          type: "example",
          title: "Berufseinsteigerin",
          context: "Bewerbung als Junior Data Analyst",
          text: "Ich habe gerade meinen Bachelor in Volkswirtschaftslehre abgeschlossen, und am meisten Spaß hat mir die Arbeit mit Daten gemacht. Für meine Bachelorarbeit habe ich drei Jahre Fahrtdaten des Leihrad-Systems meiner Stadt mit SQL und Python bereinigt und ein Dashboard gebaut, das zeigt, an welchen Stationen die Räder zuerst ausgehen. Davor war ich Werkstudentin im Studierendensekretariat meiner Uni und habe dort einen wöchentlichen Einschreibungsbericht in Excel automatisiert, für den eine Kollegin vorher fast einen ganzen Vormittag gebraucht hat. Da habe ich gemerkt, dass ich gern aus unordentlichen Daten etwas mache, das Menschen wirklich nutzen. Jetzt suche ich eine Stelle als Junior Analyst, in der ich das hauptberuflich tun kann, und Ihre ist mir aufgefallen, weil Ihr Team die Berichte baut, mit denen Ihr operatives Team jeden Tag arbeitet.",
          why: "Sie beginnt mit einem echten Projekt statt mit Adjektiven, nennt die Tools, die die Stelle verlangt, und endet bei dem, was dieses Team macht.",
        },
        {
          type: "example",
          title: "Quereinsteiger",
          context: "Ein Lehrer wechselt ins Customer Success",
          text: "Ich unterrichte seit sechs Jahren Naturwissenschaften an einem Gymnasium, und am besten bin ich darin, Menschen den Einstieg in etwas Neues leicht zu machen. Letztes Jahr habe ich den Umstieg meiner Fachschaft auf eine neue Lernplattform geleitet: Ich habe 14 Lehrkräfte geschult, die Anleitungen geschrieben und ihre Fragen das ganze erste Halbjahr beantwortet. Vor dem Lehramt habe ich im Einzelhandel gearbeitet, kenne also auch die Kundenseite. Ich wechsle ins Customer Success, weil Menschen einzuarbeiten und zu sehen, wo sie hängen bleiben, die Arbeit ist, die mir am meisten Freude gemacht hat. Ihre Stelle ist mir aufgefallen, weil es um das Onboarding von Schulen geht, und dafür sind beide Seiten meines Werdegangs nützlich.",
          why: "Sie nennt den Wechsel früh und belegt ihn mit einem Beispiel für die Fähigkeit, die die neue Stelle am meisten braucht. Der Satz zum Einzelhandel bringt Kundenerfahrung in einem einzigen Satz unter.",
        },
        {
          type: "example",
          title: "Erfahrene Fachkraft",
          context: "Ein Senior Backend Engineer",
          text: "Ich bin Backend-Entwickler mit acht Jahren Erfahrung, zuletzt bei einem Zahlungsdienstleister, wo ich ein Team aus vier Leuten leite, das unsere Checkout-API verantwortet. Am stolzesten bin ich dort auf die Umstellung unserer Zahlungswiederholungen auf eine Queue. Seitdem gibt es die doppelten Abbuchungen nicht mehr, die wir bei Ausfällen hatten, und die Rufbereitschaft ist viel ruhiger. Davor war ich drei Jahre bei einer Agentur und habe APIs für Kunden aus sehr unterschiedlichen Branchen gebaut. Dabei habe ich gelernt, mich schnell in ein neues Fachgebiet einzuarbeiten. Jetzt suche ich eine Senior-Rolle, in der ich ein System von Anfang bis Ende verantworte und andere Entwickler begleite. Ihr Team interessiert mich, weil Sie Ihre Abrechnungsplattform neu aufbauen, und das liegt nah an dem, was ich zuletzt gemacht habe.",
          why: "Sie nennt den Umfang in einer Zeile, belegt ihn mit einem Projekt und seinem Ergebnis und verbindet dann die bisherige Arbeit mit dem, was dieses Team gerade aufbaut.",
        },
      ],
    },
    {
      id: "mistakes",
      title: "Häufige Fehler",
      blocks: [
        {
          type: "ul",
          items: [
            "**Den Lebenslauf vorlesen.** Den kennen sie schon. Wähl die Teile, die für diese Stelle zählen, und verbinde sie.",
            "**Ganz von vorn anfangen.** Fang dort an, wo du heute stehst, und geh nur so weit zurück, wie es hilft. Die Grundschule gehört nicht hinein.",
            "**Zu privat werden.** Bleib beim Beruflichen. Eine kurze persönliche Note ist in Ordnung, wenn sie zur Stelle passt, aber lass Familie, Gesundheit, Religion und andere private Details weg.",
            "**Vage bleiben.** „Ich bin fleißig und teamfähig“ sagt wenig. Ein konkretes Beispiel sagt mehr als eine Liste von Adjektiven.",
            "**Zu lang reden.** Wenn du über zwei Minuten bist, komm zum Schluss und lass Fragen zu. Dein Gegenüber fragt nach, was es interessiert.",
            "**Eine Antwort für alle Stellen.** Behalte den Aufbau, aber ändere den Beleg und das „Warum diese Stelle“ für jedes Gespräch.",
            "**Weglassen, warum du diese Stelle willst.** Ohne den letzten Teil hört die Antwort einfach auf. Mit ihm weiß dein Gegenüber, wie es weitergeht.",
          ],
        },
      ],
    },
    {
      id: "adjust-it",
      title: "Pass sie an, je nachdem, wer fragt",
      blocks: [
        {
          type: "ul",
          items: [
            "**Telefoninterview mit dem Recruiter:** Halte dich kürzer und sag klar, welche Art von Stelle du willst. Recruiter prüfen oft die Grundeignung, bevor du das Team kennenlernst.",
            "**Hiring Manager**, also die Führungskraft, die die Stelle besetzt: Verwende mehr von deiner Minute auf Ergebnisse und darauf, wie du mit anderen zusammenarbeitest.",
            "**Fachliches Gespräch:** Erzähl etwas mehr über die Tools und Systeme, mit denen du gearbeitet hast, denn genau dort wird nachgefragt.",
            "**Mehrere Gesprächspartner:** Sprich die ganze Runde an und fass dich so kurz wie bei einer einzelnen Person.",
            "**Eine Lücke oder eine Kündigung:** Wenn das Thema aufkommt, sag es in einem schlichten Satz und mach weiter. Zum Beispiel: „Meine Stelle ist im März bei einer Umstrukturierung weggefallen, und seitdem mache ich eine Weiterbildung im Projektmanagement fertig.“",
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Übe sie laut",
      blocks: [
        {
          type: "p",
          text: "Sag deine Antwort vor dem Vorstellungsgespräch ein paar Mal laut, vor einer Freundin oder in die Sprachmemo-App deines Handys. Achte auf Füllwörter, auf den Teil, der zu lang wird, und darauf, ob dein letzter Satz dich klar mit der Stelle verbindet.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Bevor du übst, füge die Stellenanzeige und deinen Lebenslauf in den kostenlosen Abgleich mit der Stelle ein. Er zeigt, welche Fähigkeiten die Anzeige nennt, damit dein Beleg eine davon sein kann.",
        },
        {
          type: "p",
          text: `Du verschickst noch Bewerbungen? Sorg dafür, dass dein Lebenslauf dieselbe Geschichte erzählt wie deine Antwort, denn im Gespräch liegt er oft auf dem Tisch. Der kostenlose [Lebenslauf-Check](${SEO_PATHS.resumeChecker}) zeigt, welchen Text Bewerbersoftware aus deiner Datei liest, damit du prüfen kannst, ob er so ankommt, wie du denkst.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Wie lang sollte meine Antwort auf „Erzählen Sie etwas über sich“ sein?",
      answer:
        "Etwa eine Minute ist ein gutes Ziel, und möglichst nicht mehr als zwei. Das reicht für Gegenwart, Vergangenheit und Zukunft mit einem Beispiel und ist kurz genug, dass dein Gegenüber nachfragen kann, was es interessiert.",
    },
    {
      question: "Soll ich über mein Privatleben sprechen?",
      answer:
        "Meist nicht. Bleib bei deiner Arbeit und dieser Stelle. Ein kurzes persönliches Detail ist in Ordnung, wenn es zur Rolle passt, etwa ein Hobby mit Bezug zum Produkt, aber lass Familie, Gesundheit, Religion und andere private Details weg.",
    },
    {
      question: "Ist „Führen Sie mich durch Ihren Lebenslauf“ dieselbe Frage?",
      answer:
        "Fast. Nutze denselben Aufbau aus Gegenwart, Vergangenheit und Zukunft und halte dich etwas enger an die Reihenfolge deines Lebenslaufs. Wähl trotzdem die Teile, die für diese Stelle zählen, statt jede Zeile abzuhandeln.",
    },
    {
      question: "Was, wenn ich wenig Berufserfahrung habe?",
      answer:
        "Fang mit dem an, was du gemacht hast: Studium, Ausbildung, Projekte, Praktika, Ehrenamt oder Nebenjobs. Wähl eines und sag, was du getan hast und was daraus wurde. Sag dann, was du in dieser Stelle tun willst und warum sie dich reizt.",
    },
    {
      question: "Wie erkläre ich einen Berufswechsel in meiner Antwort?",
      answer:
        "Nenn den Wechsel in einem Satz und verbinde dann deine bisherige Arbeit mit der neuen Rolle über ein oder zwei Fähigkeiten, die du mitnimmst, belegt mit einem Beispiel. Schließ damit, warum du jetzt wechselst und warum diese Stelle passt.",
    },
    {
      question: "Soll ich meine Antwort Wort für Wort auswendig lernen?",
      answer:
        "Nein. Lern die drei Teile und dein wichtigstes Beispiel und übe laut, bis es natürlich klingt. Ein wörtlich gelerntes Skript klingt oft einstudiert, und eine vergessene Zeile kann dich aus dem Konzept bringen.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [],
};

export default article;
