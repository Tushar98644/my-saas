import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, examplePath } from "../../../paths";

const SHRM_2018 =
  "https://www.shrm.org/mena/topics-tools/news/talent-acquisition/entry-level-experience-requirements-hurting-hiring";
const THRIVE_2018 =
  "https://community.thriveglobal.com/survey-61-of-entry-level-jobs-require-3-years-of-experience";
const TALEO_REQUIRED =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html";

const article: BlogArticle = {
  slug: "entry-level-jobs-requiring-experience",
  title: "Einstiegsjob will Berufserfahrung: Trotzdem bewerben?",
  crumb: "Einstiegsjobs und Erfahrung",
  description:
    "Eine Einstiegsstelle verlangt 2 oder 3 Jahre Berufserfahrung. Wann das eine feste Regel ist, wann du dich trotzdem bewirbst und wie du Praktika zeigst.",
  topic: "Jobsuche",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Eine Stelle für Berufseinsteiger, die zwei oder drei Jahre Berufserfahrung verlangt, ist keine Seltenheit, und die Zahl ist nicht immer eine feste Regel. Hier erfährst du, wie du ein Muss von einem Wunsch unterscheidest, wann du dich trotzdem bewirbst und wie du die Erfahrung zeigst, die du hast.",
  top: {
    kind: "checklist",
    title: "Bewerben oder nicht: ein Check in zwei Minuten",
    intro:
      "Geh die Punkte mit der Stellenanzeige vor dir durch. Zeigen die meisten Antworten auf „bewerben“, bewirb dich und sag klar, was du mitbringst.",
    items: [
      "Steht die Zahl der Jahre unter „Anforderungen“ oder „Das bringst du mit“, oder unter „Wünschenswert“ oder „Von Vorteil“? Wünschenswert heißt: bewerben.",
      "Fragt das Bewerbungsformular, wie viele Jahre Erfahrung du hast? Antworte ehrlich. Diese eine Frage kann dich allein aussortieren.",
      "Ist die eigentliche Anforderung eine Zulassung, ein Abschluss oder eine Arbeitserlaubnis? Die sind meist fest.",
      "Kannst du die meisten genannten Fähigkeiten mit einem echten Beispiel aus Job, Praktikum, Projekt oder Studium belegen?",
      "Steht da „oder vergleichbare Erfahrung“? Dann zählen Projekte, Praktika und Nebenjobs.",
      "Klingt der Titel nach Junior, die Aufgaben aber nach Senior, etwa ein Team führen oder ein Budget verantworten? Dann ist die Stelle falsch ausgeschrieben. Lass sie aus.",
      "Ist die Anzeige aktuell, und wirkt das Unternehmen echt? Prüf das, bevor du eine Stunde ins Formular steckst.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "Die kurze Antwort: oft ja, bewirb dich",
      blocks: [
        {
          type: "p",
          text: "Eine Zahl an Jahren in einer Stellenanzeige steht meist stellvertretend für Fähigkeiten. Kannst du das meiste, was die Anzeige beschreibt, sind die Jahre als wünschenswert genannt und fragt das Formular nicht danach, dann bewirb dich. Fragt das Formular „Haben Sie mindestens zwei Jahre Berufserfahrung?“ und die ehrliche Antwort ist nein, lass es oder rechne mit einer schnellen Absage.",
        },
        {
          type: "p",
          text: `Das ist nicht neu. 2018 untersuchte TalentWorks mehr als 95.000 Stellenanzeigen und fand, dass die meisten Vollzeitstellen für „Einsteiger“ mindestens drei Jahre Erfahrung verlangten, wie [SHRM berichtete](${SHRM_2018}). Die Zahlen sind alt und stammen aus den USA, aber wer heute Jobbörsen liest, sieht dasselbe Muster.`,
        },
        {
          type: "p",
          text: `Derselbe [Bericht über die Untersuchung](${THRIVE_2018}) zitiert Alison Green von Ask a Manager, die Anforderungen in Stellenanzeigen eher als Wunschliste denn als Regelwerk sieht: „Wenn du glaubst, dass du den Job machen könntest, bewirb dich trotzdem.“`,
        },
      ],
    },
    {
      id: "why-they-ask",
      title: "Warum Einstiegsjobs Erfahrung verlangen",
      blocks: [
        {
          type: "ul",
          items: [
            "**Die Anzeige wurde kopiert.** Viele Stellenanzeigen entstehen aus einer älteren oder einer Vorlage, und die Zeile mit den Jahren wandert mit.",
            "**Sie ist ein Mengenfilter.** Eine Zahl dünnt einen großen Stapel schnell aus. Die Führungskraft spricht vielleicht gern mit jemandem, der ein starkes Praktikum vorweisen kann.",
            "**„Einstieg“ meint etwas anderes.** Auf manchen Jobbörsen heißt es „keine Führungsposition“, nicht „ohne Erfahrung“.",
            "**Sie wollen jemanden, der schnell loslegt.** Die Jahre sind eine Schätzung, wie viel Einarbeitung du brauchst. Zeig, dass du weniger brauchst, und die Zahl zählt weniger.",
          ],
        },
      ],
    },
    {
      id: "must-have-or-nice-to-have",
      title: "Muss oder Kann? So liest du die Anzeige",
      blocks: [
        {
          type: "p",
          text: "Die meisten Anzeigen teilen ihre Liste auf, auch wenn sie es nicht dazuschreiben. Lies sie so, wie ein Recruiter es tun würde:",
        },
        {
          type: "table",
          caption: "Wie fest ist jede Anforderung?",
          head: ["Die Anzeige sagt", "Wie fest das meist ist", "Was du tust"],
          rows: [
            [
              "Voraussetzung, Mindestanforderungen, Muss",
              "Fest, vor allem wenn das Formular danach fragt",
              "Bewirb dich, wenn du sie erfüllst oder mit echter Erfahrung nah dran bist",
            ],
            [
              "Wünschenswert, Von Vorteil, Ein Plus, Nice to have",
              "Flexibel",
              "Bewirb dich, wenn du die Muss-Liste erfüllst",
            ],
            [
              "„2+ Jahre oder vergleichbare Erfahrung“",
              "Flexibel, woher die Erfahrung stammt",
              "Zähl Praktika, Projekte, Werkstudenten-, Neben- und Ehrenamtsjobs",
            ],
            [
              "Eine Zulassung, Zertifizierung oder ein Abschluss „vorausgesetzt“",
              "Oft fest, manchmal gesetzlich vorgeschrieben",
              "Lass es, außer du hast sie oder bist dabei und das ist erlaubt",
            ],
            ["Arbeitserlaubnis für das Land", "Fest", "Beantworte die Frage im Formular ehrlich"],
          ],
        },
        {
          type: "p",
          text: `Manche Bewerbermanagementsysteme (ATS) machen die Aufteilung offiziell. In Oracle Taleo markieren Arbeitgeber Fähigkeiten und Fragen als Required oder Asset, und Recruiter können sich nur die Personen anzeigen lassen, die jede Required-Anforderung erfüllen ([Oracle-Dokumentation](${TALEO_REQUIRED})). Ein Asset ist ein Plus, keine Hürde. Mehr im [Taleo-Ratgeber](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "the-years-question",
      title: "Achte auf die Frage nach den Jahren im Formular",
      blocks: [
        {
          type: "p",
          text: "Die Formulierung der Anzeige ist das eine. Eine Frage im Bewerbungsformular ist etwas anderes. Fragt ein Formular „Wie viele Jahre Erfahrung haben Sie mit Salesforce?“ oder „Haben Sie zwei oder mehr Jahre Erfahrung im Marketing?“, kann der Arbeitgeber das System so eingestellt haben, dass manche Antworten automatisch abgelehnt werden. Greenhouse, Workday, Taleo und andere erlauben das alle.",
        },
        {
          type: "p",
          text: `Antworte immer ehrlich. Eine Absage wegen einer ehrlichen Antwort kostet dich eine Stelle; eine falsche Antwort, die im Vorstellungsgespräch oder bei einer Überprüfung auffliegt, kann dich das Angebot kosten. [Warum die Absage Minuten nach der Bewerbung kommt](${blogPath("instant-rejection-knockout-questions")}) erklärt, wie diese Fragen in jedem System funktionieren.`,
        },
      ],
    },
    {
      id: "what-counts",
      title: "Was als Erfahrung zählt",
      blocks: [
        {
          type: "p",
          text: "Mehr, als du vielleicht denkst, solange du beschreiben kannst, was du getan hast. All das kann zählen, vor allem wenn die Anzeige „oder vergleichbar“ sagt:",
        },
        {
          type: "ul",
          items: [
            "**Praktika, Werkstudentenjobs und die Praxisphasen eines dualen Studiums**, bezahlt oder nicht.",
            "**Nebenjobs**, auch außerhalb deines Fachs, für Fähigkeiten wie Kundenkontakt, Planung oder den Umgang mit Geld.",
            "**Projekte**: eine Abschlussarbeit, ein Studienprojekt, ein Portfolio-Stück, eine App, die du gebaut hast, eine Kampagne für einen Verein.",
            "**Freiberufliche Arbeit**, auch kleine Aufträge für lokale Betriebe.",
            "**Ehrenamt**, bei dem du echte Arbeit gemacht hast, etwa eine Spendenaktion organisiert oder die Social-Media-Kanäle eines Vereins betreut.",
            "**Stellen als studentische oder wissenschaftliche Hilfskraft, Laborarbeit und Tutorien.**",
            "**Wehrdienst oder Freiwilligendienst**, etwa ein FSJ oder der Bundesfreiwilligendienst.",
          ],
        },
        {
          type: "note",
          text: "Fragt ein Formular nach Jahren, zähl nur, was du in einem Vorstellungsgespräch erklären könntest. Steht in der Frage „Berufserfahrung“, zählen Praktika meist mit, Studienprojekte meist nicht. Im Zweifel rundest du ab.",
        },
      ],
    },
    {
      id: "show-it",
      title: "So zeigst du sie im Lebenslauf",
      blocks: [
        {
          type: "p",
          text: "Führe sie auf wie eine Stelle: Titel, wo, wann und zwei oder drei Zeilen dazu, was du getan hast und was dabei herauskam. Nimm für Fähigkeiten, die du wirklich eingesetzt hast, die Worte der Anzeige. Hast du ein Praktikumszeugnis oder ein Arbeitszeugnis aus dem Nebenjob, leg es der Bewerbung bei.",
        },
        {
          type: "example",
          title: "Ein Studienprojekt, als Erfahrung geschrieben",
          context: "Erfunden, für eine Junior-Stelle im Marketing, die 2 Jahre verlangt",
          text: "Marketing-Leitung, studentisches Café (ehrenamtlich), Sept. 2025 bis Mai 2026. Drei Instagram-Posts pro Woche geplant und veröffentlicht; den Account in zwei Semestern von etwa 300 auf etwa 1.100 Follower gebracht. Eine Stempelkarten-Aktion eingeführt, die das Café heute noch nutzt.",
          why: "Es liest sich wie eine Stelle, nennt die Arbeit, die die Anzeige verlangt, und gibt ehrliche, gerundete Zahlen, die man im Vorstellungsgespräch erklären kann.",
        },
        {
          type: "p",
          text: `Keine Zahlen, auf die du zeigen kannst? [Erfolge im Lebenslauf ohne Zahlen belegen](${blogPath("quantify-resume-without-numbers")}) zeigt, was du stattdessen zählen kannst. Das [Lebenslauf-Beispiel für Absolventen](${examplePath("new-grad")}) zeigt, wie die ganze Seite zusammenpasst, und der kostenlose [Check für Lebenslauf-Zeilen](${SEO_PATHS.bulletChecker}) markiert Zeilen, die schwach beginnen oder kein Ergebnis nennen.`,
        },
      ],
    },
    {
      id: "check-one-post",
      title: "Prüf eine Anzeige, bevor du dich bewirbst",
      blocks: [
        {
          type: "p",
          text: `Füge eine Anzeige in den kostenlosen [Stellenanzeigen-Check](${SEO_PATHS.jobPostChecker}) ein und sieh, wie die verlangte Erfahrung und die Fähigkeiten im Vergleich zu ähnlichen offenen Stellen aussehen. Verlangt sie weit mehr als die anderen, ist das oft ein Zeichen für eine kopierte Anzeige oder eine falsch ausgeschriebene Stelle.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Füge dann deinen Lebenslauf und die Anzeige in den kostenlosen Abgleich mit der Stelle ein. Er listet die Fähigkeiten, die die Anzeige nennt, und welche davon dein Lebenslauf zeigt, damit du weißt, was du vor der Bewerbung ergänzen solltest.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Soll ich mich bewerben, wenn die Stelle 2 Jahre verlangt und ich 1 habe?",
      answer:
        "Meist ja, wenn du die meisten anderen Anforderungen erfüllst und das Formular nicht verlangt, dass du zwei Jahre bestätigst. Zeig das eine Jahr deutlich, dazu Praktika oder Projekte, die dieselben Fähigkeiten abdecken.",
    },
    {
      question: "Zählt ein Praktikum als Berufserfahrung?",
      answer:
        "In den meisten Fällen ja. Führe es auf wie eine Stelle, mit dem, was du getan hast und was dabei herauskam. Fragt ein Formular ausdrücklich nach Berufserfahrung in Vollzeit, beantworte genau diese Frage.",
    },
    {
      question: "Ist es unehrlich, sich ohne die verlangten Jahre zu bewerben?",
      answer:
        "Nein. Eine Bewerbung ist die Bitte, berücksichtigt zu werden. Zum Problem wird es erst, wenn du Erfahrung behauptest, die du nicht hast, im Lebenslauf oder in einer Antwort im Formular.",
    },
    {
      question: "Was bedeutet „oder vergleichbare Erfahrung“?",
      answer:
        "Dass der Arbeitgeber die Fähigkeiten auch aus etwas anderem als einer Vollzeitstelle akzeptiert, etwa aus Praktika, Projekten, freiberuflicher Arbeit oder dem Studium. Zeig, woher du jede verlangte Fähigkeit hast.",
    },
    {
      question: "Warum verlangen Einstiegsjobs überhaupt Erfahrung?",
      answer:
        "Oft wurde die Anzeige von einer älteren kopiert, die Zahl ist ein schneller Filter für einen großen Stapel, oder das Team hofft auf jemanden, der weniger Einarbeitung braucht. Die Fähigkeiten hinter der Zahl zählen mehr als die Zahl.",
    },
  ],
  tools: ["jobMatch", "bulletChecker", "resumeChecker"],
  related: [
    "instant-rejection-knockout-questions",
    "quantify-resume-without-numbers",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
