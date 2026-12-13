import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";

const INC_BOCK =
  "https://www.inc.com/bill-murphy-jr/google-recruiters-say-these-5-resume-tips-including-x-y-z-formula-will-improve-your-odds-of-getting-hired-at-google.html";
const GOVEXEC_BOCK =
  "https://www.govexec.com/management/2016/03/google-just-revealed-incredibly-simple-formula-killer-resumes/126536/";

const article: BlogArticle = {
  slug: "xyz-resume-formula",
  title: "XYZ-Formel im Lebenslauf: 30 Beispiele nach Beruf",
  crumb: "XYZ-Formel für den Lebenslauf",
  description:
    "Die XYZ-Formel für den Lebenslauf, „X erreicht, gemessen an Y, durch Z“, mit Vorlage zum Ausfüllen und 30 Beispielen aus Handel, Pflege, Schule und mehr.",
  topic: "Lebenslauf",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Die XYZ-Formel macht aus einer Aufgabe ein Ergebnis: „[X] erreicht, gemessen an [Y], durch [Z].“ X ist, was du erreicht hast, Y die Zahl oder der Beleg und Z, wie du es geschafft hast. Unten findest du eine Vorlage zum Ausfüllen, eine Kurzform und 30 Beispiele aus sechs Berufsfeldern.",
  top: {
    kind: "template",
    title: "Die XYZ-Vorlage zum Ausfüllen",
    intro:
      "Füll die Klammern für eine Zeile deines Lebenslaufs aus und lies sie laut. Wenn sie auf der Seite länger als zwei Zeilen wird, nimm die Kurzform weiter unten.",
    parts: [
      {
        label: "X: das Ergebnis",
        hint: "Was sich durch dich verändert hat",
        text: "[was du verbessert, aufgebaut, behoben oder geliefert hast] [Verb im Partizip, etwa „gesenkt“, „eingeführt“]",
      },
      {
        label: "Y: der Maßstab",
        hint: "Eine Zahl oder, ohne Zahl, der Umfang",
        text: "[wie viel, wie viele, wie schnell oder für wen: „für 40 Kunden am Tag“, „von 5 auf 2 Tage“]",
      },
      {
        label: "Z: wie du es geschafft hast",
        hint: "Die Fähigkeit oder Handlung, auf die es der Stelle ankommt",
        text: "durch [das, was du konkret getan hast, mit einem Tool oder einer Methode aus der Stellenanzeige, wenn es passt]",
      },
    ],
  },
  sections: [
    {
      id: "where-it-came-from",
      title: "Woher die XYZ-Formel kommt",
      blocks: [
        {
          type: "p",
          text: `Die Formel wird Laszlo Bock zugeschrieben, dem früheren Personalchef von Google, der sie als Tipp für bessere Lebensläufe weitergegeben hat ([Inc.](${INC_BOCK})). In einem Interview mit der New York Times formulierte er sie so: „I accomplished X, relative to Y, by doing Z“, also: Ich habe X erreicht, gemessen an Y, indem ich Z getan habe ([Government Executive](${GOVEXEC_BOCK})).`,
        },
        {
          type: "p",
          text: "Sie gilt nicht nur bei Google. Sie funktioniert für jeden Job, weil sie die drei Dinge erzwingt, die man in einer Zeile sucht: was du getan hast, wie gut und wie.",
        },
      ],
    },
    {
      id: "how-to-write-one",
      title: "So schreibst du eine XYZ-Zeile",
      blocks: [
        {
          type: "ol",
          items: [
            "**Fang bei einer Aufgabe an.** Nimm eine schlichte Zeile aus deinem Lebenslauf, etwa „Bearbeitung von Kundenbeschwerden“.",
            "**Frag „Na und?“.** Was wurde besser, weil du es getan hast? Weniger Beschwerden, schnellere Antworten, ein zufriedenerer Kunde. Das ist X.",
            "**Such den Maßstab.** Eine Anzahl, eine Zeit, Geld, eine Bewertung oder der Umfang (wie viele Menschen, wie oft). Das ist Y.",
            "**Nenn das Wie.** Die Handlung oder Fähigkeit dahinter, am besten eine, die die Stellenanzeige verlangt. Das ist Z.",
            "**Stell um, wenn es sich besser liest.** Die Teile dürfen in jeder Reihenfolge stehen. Im Deutschen liest sich das Verb am Ende oft am natürlichsten: „Erstattungsanfragen durch neu geschriebene Bestellbestätigungen um ein Drittel gesenkt.“",
          ],
        },
        {
          type: "note",
          text: "Jedes Beispiel unten ist erfunden und zeigt nur die Form. Setz deine eigenen, echten Zahlen ein; erfinde nie eine.",
        },
      ],
    },
    {
      id: "retail-examples",
      title: "Beispiele aus dem Einzelhandel",
      blocks: [
        {
          type: "ul",
          items: [
            "Zusatzverkäufe an der Kasse von rund 15 auf 25 am Tag gesteigert, indem ich bei jedem Elektronikkauf Batterien und Hüllen angeboten habe.",
            "Wartezeit an der Kasse am Wochenende auf unter 5 Minuten gesenkt, indem ich 4 Lagerkräfte für eine zweite Kasse eingearbeitet habe.",
            "Inventurdifferenzen im Kosmetikgang um rund 1.200 Euro pro Quartal reduziert, indem ich hochwertige Artikel in Sichtweite der Theke platziert habe.",
            "Die monatliche Inventur in 2 statt 3 Nächten abgeschlossen, indem ich die Filiale in Zonen aufgeteilt und jeder Zone einen Scanner zugeteilt habe.",
            "Drei Monate in Folge die beste Kundenbewertung der Filiale erreicht, indem ich jeden Kunden innerhalb einer Minute in der Abteilung begrüßt habe.",
          ],
        },
      ],
    },
    {
      id: "nursing-examples",
      title: "Beispiele aus der Pflege",
      blocks: [
        {
          type: "ul",
          items: [
            "Übergabezeit beim Schichtwechsel von rund 40 auf 25 Minuten verkürzt, indem ich auf einer chirurgischen Station mit 30 Betten einen einseitigen Übergabebogen am Bett eingeführt habe.",
            "Stürze auf der Station von 6 auf 2 pro Quartal reduziert, indem ich stündliche Kontrollrunden und Prüfungen der Bettalarme bei Risikopatienten geleitet habe.",
            "Im ersten Jahr des Praxisanleiter-Programms 12 neue Pflegekräfte eingearbeitet, mit einer sechswöchigen Checkliste, die ich mit der Praxisanleitung entwickelt habe.",
            "Entlassungsgespräche vor dem Verlassen der Station von den meisten auf alle Patienten ausgeweitet, indem ich einen Rückfrage-Schritt in die Entlassungs-Checkliste aufgenommen habe.",
            "In einem Jahr 3 Medikationsfehler vor der Gabe entdeckt, indem ich Hochrisiko-Medikamente am Bett mit der Anordnung abgeglichen habe.",
          ],
        },
      ],
    },
    {
      id: "teaching-examples",
      title: "Beispiele aus der Schule",
      blocks: [
        {
          type: "ul",
          items: [
            "Den Anteil meiner Achtklässler, die altersgerecht lesen, in einem Jahr von etwa der Hälfte auf zwei Drittel gesteigert, mit Lesegruppen dreimal pro Woche.",
            "Fehlende Hausaufgaben in zwei Mathekursen um rund ein Drittel reduziert, mit wöchentlichen Checklisten und einer Nachricht an die Eltern jeden Freitag.",
            "Eine Unterrichtsreihe mit 10 Stunden zur Klimaforschung entwickelt, die heute alle 4 Lehrkräfte der Fachschaft nutzen.",
            "Die Robotik-AG von 8 auf 30 Schüler vergrößert, indem ich an einem regionalen Wettbewerb teilgenommen und in der Mittagspause geworben habe.",
            "Die Notenverwaltung der Fachschaft in einem Halbjahr auf ein gemeinsames Online-Notenbuch umgestellt, indem ich 9 Lehrkräfte in zwei Nachmittagsschulungen eingearbeitet habe.",
          ],
        },
      ],
    },
    {
      id: "customer-support-examples",
      title: "Beispiele aus dem Kundenservice",
      blocks: [
        {
          type: "ul",
          items: [
            "Erste Antwortzeit bei E-Mail-Tickets von 9 auf 2 Stunden gesenkt, indem ich Textbausteine für die 20 häufigsten Fragen angelegt habe.",
            "Tickets zu Rechnungen um rund 150 im Monat reduziert, indem ich 12 Hilfeartikel zu Rechnungen und Erstattungen geschrieben habe.",
            "Über 2.000 Chats eine Kundenzufriedenheit von 4,8 auf einer Fünf-Punkte-Skala gehalten, indem ich jeden ungelösten Chat innerhalb eines Tages nachverfolgt habe.",
            "In einem Quartal 8 Kunden gehalten, die kündigen wollten, indem ich ein Einrichtungsgespräch angeboten und ihre Probleme beim Onboarding behoben habe.",
            "Die Einarbeitung neuer Mitarbeiter von 4 auf 2 Wochen verkürzt, indem ich eine Sammlung aufgezeichneter Durchgänge echter Tickets angelegt habe.",
          ],
        },
        {
          type: "p",
          text: `Einen ganzen Lebenslauf aus dem Support zeigt das [Lebenslauf-Beispiel für den Kundenservice](${examplePath("customer-support")}).`,
        },
      ],
    },
    {
      id: "hospitality-examples",
      title: "Beispiele aus der Gastronomie und Hotellerie",
      blocks: [
        {
          type: "ul",
          items: [
            "Die Online-Bewertung des Hotels in einem Jahr von 4,1 auf 4,5 verbessert, indem ich auf jede Bewertung geantwortet und die 3 häufigsten Beschwerden mit dem Housekeeping behoben habe.",
            "Bonzeiten in der Küche am Freitagabend von 22 auf 15 Minuten verkürzt, indem ich die Linie in Vorbereitungs- und Finish-Posten aufgeteilt habe.",
            "Wöchentliche Lebensmittelabfälle um rund 300 Euro reduziert, mit täglichen Sollbeständen und Etiketten nach dem First-in-first-out-Prinzip.",
            "In einer Saison 14 private Veranstaltungen gebucht, mit einer einfachen Eventkarte und einer Antwort auf jede Anfrage noch am selben Tag.",
            "In einem Sommer 10 neue Servicekräfte eingearbeitet, mit einem zweiseitigen Leitfaden zu Speise- und Weinkarte und je einer erfahrenen Kollegin als Patin.",
          ],
        },
      ],
    },
    {
      id: "software-and-data-examples",
      title: "Beispiele aus Software und Daten",
      blocks: [
        {
          type: "ul",
          items: [
            "Ladezeit der Checkout-Seite von 3,2 auf 1,4 Sekunden verkürzt, durch Lazy Loading von Bildern und das Entfernen zweier ungenutzter Skripte.",
            "Doppelte Abbuchungen bei Zahlungsausfällen gestoppt, indem ich Wiederholungen mit Idempotenz-Schlüsseln in eine Queue verlagert habe.",
            "Dem Analytics-Team rund 6 Stunden pro Woche gespart, indem ich einen manuellen Excel-Bericht durch ein automatisch aktualisiertes Dashboard mit SQL und Looker ersetzt habe.",
            "Fehlgeschlagene nächtliche Datenladungen in einem Quartal von mehreren im Monat auf null gesenkt, mit Zeilenzahl-Prüfungen und Alarmen in der Pipeline.",
            "Den Offline-Modus der Mobile-App 2 Wochen früher ausgeliefert, indem ich die Arbeit in 5 kleine Releases hinter Feature Flags aufgeteilt habe.",
          ],
        },
        {
          type: "p",
          text: `Ganze Beispiele findest du für [Softwareentwickler](${examplePath("software-engineer")}) und [Datenanalysten](${examplePath("data-analyst")}).`,
        },
      ],
    },
    {
      id: "short-form",
      title: "Wenn XYZ zu lang wird: die Kurzform",
      blocks: [
        {
          type: "p",
          text: "Eine vollständige XYZ-Zeile kann auf der Seite drei Zeilen lang werden. Dann behalte Ergebnis und Maßstab und kürze das Wie auf ein paar Wörter:",
        },
        {
          type: "example",
          title: "Lang und kurz",
          context: "Dieselbe erfundene Zeile, zweimal",
          text: "Lang: Erste Antwortzeit bei E-Mail-Tickets von 9 auf 2 Stunden gesenkt, indem ich Textbausteine für die 20 häufigsten Fragen angelegt und Rechnungstickets in eine eigene Warteschlange geleitet habe. Kurz: Erste Antwortzeit mit Textbausteinen und Ticket-Routing von 9 auf 2 Stunden gesenkt.",
          why: "Die Kurzform behält die Zahl und die Methode, nach denen Leser die Zeile absuchen, und lässt das Detail weg, das du im Vorstellungsgespräch erklären kannst.",
        },
      ],
    },
    {
      id: "xyz-vs-star-vs-car",
      title: "XYZ, STAR oder CAR",
      blocks: [
        {
          type: "table",
          caption: "Drei Formeln und wofür jede passt",
          head: ["Formel", "Teile", "Am besten für"],
          rows: [
            ["XYZ", "Ergebnis, Maßstab, Wie", "Zeilen im Lebenslauf"],
            [
              "CAR",
              "Challenge, Action, Result (Herausforderung, Handlung, Ergebnis)",
              "Zeilen im Lebenslauf mit einem Problem, das sich zu nennen lohnt",
            ],
            [
              "STAR",
              "Situation, Task, Action, Result (Situation, Aufgabe, Handlung, Ergebnis)",
              "Mündliche Antworten im Vorstellungsgespräch",
            ],
          ],
        },
        {
          type: "p",
          text: "Alle drei sagen im Grunde dasselbe: was du getan hast und was daraus wurde. XYZ ist die knappste, darum passt sie zu einer einzelnen Zeile. STAR hat Platz für Kontext und passt deshalb zu einer Antwort im Gespräch.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Keine Zahl zur Hand?",
      blocks: [
        {
          type: "p",
          text: `Nicht jeder Job hat ein Dashboard. Y kann statt eines Ergebnisses auch der Umfang sein: wie viele Menschen du betreut hast, wie oft, wie groß das Budget, wie viele Standorte. „30 Lehrkräfte unterstützt“ oder „für ein Restaurant mit 120 Plätzen“ geben beide ein Gefühl für die Größe. Schätzungen sind in Ordnung, wenn du sie kennzeichnest („rund“, „etwa“) und erklären könntest, wie du darauf kommst. Mehr Wege zu einer Zahl findest du in [Erfolge im Lebenslauf messbar machen, ohne Zahlen](${blogPath("quantify-resume-without-numbers")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Teste deine Zeilen",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Füge deine Zeilen in den kostenlosen Check für Lebenslauf-Zeilen ein. Er markiert Zeilen, die schwach beginnen, kein Ergebnis nennen oder auf Floskeln setzen, damit du weißt, welche die XYZ-Formel brauchen.",
        },
        {
          type: "p",
          text: `Mit einem kostenlosen Otto-Konto bekommst du außerdem ${PLANS.free.limits.fix} KI-Verbesserungen pro Monat im [Lebenslauf-Generator](${SEO_PATHS.resumeBuilder}). Warum ergebnisorientierte Zeilen zählen, wenn keine Antworten kommen, steht in [Keine Einladungen zum Gespräch? Der 10-Minuten-Check](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Was ist die XYZ-Formel für den Lebenslauf?",
      answer:
        "Ein Muster für eine Zeile im Lebenslauf: „[X] erreicht, gemessen an [Y], durch [Z].“ X ist das Ergebnis, Y die Zahl oder der Beleg und Z die Handlung oder Fähigkeit dahinter.",
    },
    {
      question: "Wer hat die XYZ-Formel erfunden?",
      answer:
        "Sie wird Laszlo Bock zugeschrieben, dem früheren Personalchef von Google. Er hat sie als Tipp für Lebensläufe weitergegeben und in einem Interview mit der New York Times als „I accomplished X, relative to Y, by doing Z“ beschrieben.",
    },
    {
      question: "Muss jede Zeile der XYZ-Formel folgen?",
      answer:
        "Nein. Nutze sie für deine stärksten Zeilen, vor allem die obersten zwei oder drei bei jedem Job. Ein paar kurze Zeilen zu Umfang oder Tools daneben sind in Ordnung.",
    },
    {
      question: "Passt die XYZ-Formel auch in einen tabellarischen Lebenslauf?",
      answer:
        "Ja. Im deutschen tabellarischen Lebenslauf stehen unter jeder Station meist ein paar Stichpunkte, und genau dort passen XYZ-Zeilen hin. Für englischsprachige Bewerbungen, ob Resume oder CV, funktioniert die Formel genauso.",
    },
    {
      question: "Was, wenn meine Ergebnisse Teamarbeit waren?",
      answer:
        "Sag es und nenn deinen Anteil: „Bonzeiten von 22 auf 15 Minuten mitgesenkt, indem ich mit dem Küchenchef die Aufteilung der Vorbereitungsposten neu geplant habe.“ Wer ein Teamergebnis allein für sich beansprucht, fällt im Vorstellungsgespräch schnell auf.",
    },
  ],
  tools: ["bulletChecker", "aiResumeCheck", "jobMatch"],
  related: [
    "quantify-resume-without-numbers",
    "resume-for-ai-screening",
    "why-am-i-not-getting-interviews",
  ],
};

export default article;
