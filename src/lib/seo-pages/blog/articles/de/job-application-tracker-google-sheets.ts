import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const SHEETS_DROPDOWN = "https://support.google.com/docs/answer/186103";
const SHEETS_COLORS = "https://support.google.com/docs/answer/78413";
const WASHINGTON_LOG = "https://esd.wa.gov/job-search";
const UK_CLAIMANT_COMMITMENT =
  "https://www.gov.uk/government/publications/universal-credit-and-your-claimant-commitment-quick-guide/universal-credit-and-your-claimant-commitment";

const article: BlogArticle = {
  slug: "job-application-tracker-google-sheets",
  title: "Bewerbungen tracken: Vorlage für Google Sheets",
  crumb: "Bewerbungs-Tracker in Sheets",
  description:
    "Bau dir in drei Minuten eine kostenlose Bewerbungsübersicht in Google Sheets oder Excel: Spalten, Statusliste und eine Formel, die Nachfass-Termine setzt.",
  topic: "Jobsuche",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Eine Übersicht für die Jobsuche muss nur drei Fragen beantworten: Wo habe ich mich beworben, wie ist der Stand, und bei wem frage ich heute nach? Diese Vorlage erledigt das in einer Google-Tabelle, mit einem Nachfass-Datum, das sich selbst einträgt. Sie funktioniert auch in Excel.",
  top: {
    kind: "template",
    title: "Der Tracker in vier Teilen",
    intro:
      "Kopiere die Teile in eine neue Tabelle. Die Schritte unten sagen, wohin jeder gehört. Ohne Anmeldung, ohne Add-ons. Die Formeln sind für eine deutsch eingestellte Tabelle geschrieben.",
    parts: [
      {
        label: "Spalten",
        hint: "In Zelle A1 einfügen, dann auf Spalten aufteilen",
        text: "Unternehmen,Stelle,Link,Bewerbersystem,Beworben am,Lebenslauf-Version,Status,Nächster Schritt,Nachfassen am,Kontakt,Gehaltsspanne,Notizen",
      },
      {
        label: "Statusliste",
        hint: "Das Drop-down für Spalte G",
        text: "Gemerkt, Beworben, Erstgespräch, Vorstellungsgespräch, Angebot, Absage, Keine Antwort",
      },
      {
        label: "Nachfass-Formel",
        hint: "In I2 einfügen, dann nach unten ziehen",
        text: '=WENN(E2="";"";E2+7)',
      },
      {
        label: "Farbregel für heute fällig",
        hint: "Benutzerdefinierte Formel für A2:L1000",
        text: '=UND($G2="Beworben";$I2<>"";$I2<=HEUTE())',
      },
    ],
  },
  sections: [
    {
      id: "set-it-up",
      title: "In drei Schritten eingerichtet",
      blocks: [
        {
          type: "ol",
          items: [
            "**Leg die Tabelle und die Kopfzeile an.** Öffne [sheets.new](https://sheets.new), um eine leere Google-Tabelle zu starten. Füge die Spalten-Zeile in A1 ein und wähle Daten, dann Text in Spalten aufteilen. Fixiere die Zeile mit Ansicht, dann Fixieren, dann 1 Zeile.",
            `**Füge das Status-Drop-down hinzu.** Markiere Spalte G ab G2 abwärts, wähle Einfügen, dann Drop-down, und trag die sieben Status als Optionen ein ([Anleitung von Google](${SHEETS_DROPDOWN})).`,
            `**Füge das Nachfass-Datum und die Farbe hinzu.** Füge die Formel in I2 ein und zieh sie nach unten; formatiere Spalte I als Datum mit Format, dann Zahl, dann Datum. Markiere dann A2:L1000, wähle Format, dann Bedingte Formatierung, nimm „Benutzerdefinierte Formel ist“ und füge die Farbregel ein ([Anleitung von Google](${SHEETS_COLORS})). Zeilen, bei denen eine Nachfrage fällig ist, leuchten jetzt auf.`,
          ],
        },
        {
          type: "note",
          text: "Du nutzt Excel? Füge die Spalten-Zeile in A1 ein und nimm Daten, dann Text in Spalten, mit Komma als Trennzeichen. Das Drop-down ist die Datenüberprüfung mit einer Liste, und die Farbregel gehört unter Bedingte Formatierung, Neue Regel, „Formel zur Ermittlung der zu formatierenden Zellen verwenden“. Die Formeln funktionieren in einem deutschen Excel wie geschrieben. Ist deine Tabelle auf Englisch eingestellt, nimm IF, AND und TODAY statt WENN, UND und HEUTE und Kommas statt Semikolons.",
        },
      ],
    },
    {
      id: "columns",
      title: "Wofür jede Spalte da ist",
      blocks: [
        {
          type: "table",
          caption: "Die zwölf Spalten",
          head: ["Spalte", "Was hineinkommt", "Warum sie da ist"],
          rows: [
            [
              "Unternehmen",
              "Der Name des Arbeitgebers",
              "Zum Sortieren und um doppelte Bewerbungen zu erkennen",
            ],
            [
              "Stelle",
              "Der genaue Stellentitel aus der Anzeige",
              "Zwei Stellen bei einer Firma sehen später gleich aus",
            ],
            [
              "Link",
              "Die Adresse der Stellenanzeige",
              "Anzeigen verschwinden; speichere den Text auch in den Notizen",
            ],
            [
              "Bewerbersystem",
              "Workday, Greenhouse, Lever und so weiter (steht oft in der Adresse der Bewerbungsseite)",
              "Jedes nutzt andere Status-Wörter und ein anderes Login",
            ],
            [
              "Beworben am",
              "Der Tag, an dem du sie abgeschickt hast",
              "Ab hier zählt die Nachfass-Formel",
            ],
            [
              "Lebenslauf-Version",
              "Der Dateiname, den du geschickt hast, etwa „Lebenslauf-Datenanalyst-v3“",
              "Damit du dich mit der Version vorbereitest, die sie wirklich gelesen haben",
            ],
            ["Status", "Einer der sieben Status", "Ein Blick zeigt, wo alles steht"],
            [
              "Nächster Schritt",
              "Was du als Nächstes tust, in ein paar Worten",
              "Macht aus der Tabelle eine To-do-Liste",
            ],
            [
              "Nachfassen am",
              "Von der Formel ausgefüllt: eine Woche nach der Bewerbung",
              "Damit nichts untergeht",
            ],
            [
              "Kontakt",
              "Recruiter oder Empfehlungsgeber, mit E-Mail oder LinkedIn",
              "Bei wem du nachfragst",
            ],
            [
              "Gehaltsspanne",
              "Die genannte Spanne, falls es eine gibt",
              "Praktisch, wenn die Frage nach der Gehaltsvorstellung kommt",
            ],
            ["Notizen", "Kennziffer, Namen aus den Gesprächen, alles andere", "Dein Gedächtnis"],
          ],
        },
        {
          type: "p",
          text: `Die zwei Spalten, die die meisten Vorlagen auslassen, sind die nützlichen. **Lebenslauf-Version** zählt, sobald du deinen Lebenslauf für verschiedene Stellen anpasst: Ruft ein Recruiter an, willst du die Version vor dir haben, die er gesehen hat. **Bewerbersystem** sagt dir, wie du den Status im Portal liest (siehe [Workday: was dein Bewerbungsstatus bedeutet](${blogPath("workday-application-status")})) und welches Login du brauchst.`,
        },
      ],
    },
    {
      id: "statuses",
      title: "Eine Statusliste, immer gleich benutzt",
      blocks: [
        {
          type: "table",
          caption: "Die sieben Status",
          head: ["Status", "Nimm ihn, wenn"],
          rows: [
            ["Gemerkt", "Du dich bewerben willst, es aber noch nicht getan hast"],
            ["Beworben", "Du die Bewerbung abgeschickt hast"],
            [
              "Erstgespräch",
              "Ein Telefonat mit dem Recruiter oder eine erste Runde vereinbart oder erledigt ist",
            ],
            ["Vorstellungsgespräch", "Du in Gesprächen mit dem Team bist"],
            ["Angebot", "Du ein Angebot hast"],
            ["Absage", "Sie Nein gesagt haben"],
            ["Keine Antwort", "Du nachgefragt und trotzdem nichts gehört hast; du hast abgehakt"],
          ],
        },
        {
          type: "p",
          text: "Bleib bei diesen sieben. Eine Liste mit zwanzig Status lässt sich schwer pflegen, und die Zählungen unten ergeben keinen Sinn mehr.",
        },
      ],
    },
    {
      id: "follow-up-formula",
      title: "Wie Nachfass-Datum und Farben funktionieren",
      blocks: [
        {
          type: "p",
          text: "Die Formel in Spalte I zählt sieben Tage zum Datum in Spalte E hinzu und bleibt leer, bis du ein Datum einträgst. Lieber zwei Wochen? Ändere die 7 in 14.",
        },
        {
          type: "p",
          text: 'Die Farbregel hebt eine Zeile hervor, wenn ihr Status noch Beworben ist und ihr Nachfass-Datum heute oder früher liegt. Hast du nachgefragt, ändere das Datum in I von Hand auf den nächsten Termin oder setz den Status weiter. Füge eine zweite Regel mit der Formel =ODER($G2="Absage";$G2="Keine Antwort") und grauer Füllung hinzu, um abgeschlossene Zeilen auszublenden.',
        },
      ],
    },
    {
      id: "weekly-review",
      title: "Ein Wochen-Check in 15 Minuten",
      blocks: [
        {
          type: "ol",
          items: [
            "Sortiere nach Nachfassen am und schick die fälligen Nachfragen.",
            "Aktualisiere jeden Status, der sich diese Woche geändert hat. Sieh für die stillen Bewerbungen im Portal des jeweiligen Systems nach.",
            "Setz alles, was 30 Tage alt ist und keine Antwort hat, auf Keine Antwort.",
            "Sieh dir die Zeilen mit Gemerkt an und wähle die, auf die du dich diese Woche bewerben willst.",
            "Wirf einen Blick auf die Zählungen (nächster Abschnitt) und entscheide eine Sache, die du änderst.",
          ],
        },
      ],
    },
    {
      id: "numbers-to-watch",
      title: "Die Zahlen, auf die du achtest",
      blocks: [
        {
          type: "p",
          text: "Setz diese in eine freie Spalte oder ein zweites Tabellenblatt, um jeden Status zu zählen:",
        },
        {
          type: "ul",
          items: [
            '=ZÄHLENWENN(G:G;"Beworben") für offene Bewerbungen.',
            '=ZÄHLENWENN(G:G;"Erstgespräch") für Erstgespräche.',
            '=ZÄHLENWENN(G:G;"Vorstellungsgespräch") für Vorstellungsgespräche.',
          ],
        },
        {
          type: "p",
          text: `Wo die Zahlen stocken, zeigt dir, was du ändern solltest. Viele Bewerbungen und keine Erstgespräche deuten meist auf den Lebenslauf oder die Passung: Prüf mit dem kostenlosen [Abgleich mit der Stelle](${SEO_PATHS.jobMatch}), ob jeder die Muss-Anforderungen der Anzeige zeigt. Erstgespräche, aus denen keine Vorstellungsgespräche werden, deuten auf das erste Telefonat, und Gespräche, aus denen keine Angebote werden, auf die Gespräche selbst.`,
        },
      ],
    },
    {
      id: "job-search-log",
      title: "Als Nachweis deiner Bewerbungen nutzen",
      blocks: [
        {
          type: "p",
          text: `Beziehst du Arbeitslosengeld oder Bürgergeld, musst du womöglich festhalten, wo du dich beworben hast; die Agentur für Arbeit oder das Jobcenter kann Nachweise deiner Eigenbemühungen verlangen. Zwei Beispiele aus anderen Ländern: Der US-Bundesstaat Washington sagt, du musst ein Protokoll aller Aktivitäten deiner Jobsuche führen, und kann die genannten Arbeitgeber kontaktieren ([Washington ESD](${WASHINGTON_LOG})). In Großbritannien kann die Vereinbarung zum Universal Credit regelmäßige Jobsuche umfassen ([GOV.UK](${UK_CLAIMANT_COMMITMENT})).`,
        },
        {
          type: "p",
          text: "Diese Tabelle enthält schon das meiste, was solche Nachweise verlangen: Arbeitgeber, Stelle, Datum und Kontakt. Die Regeln unterscheiden sich je nach Land und Stelle, prüf also, was deine Behörde verlangt, und ergänze jede fehlende Spalte, etwa wie du dich beworben hast.",
        },
      ],
    },
    {
      id: "when-a-sheet-stops-working",
      title: "Wenn eine Tabelle nicht mehr mitkommt",
      blocks: [
        {
          type: "p",
          text: "Eine Tabelle funktioniert gut, bis du dich jede Woche auf viele Stellen bewirbst und die Neuigkeiten schneller per E-Mail kommen, als du sie übertragen kannst. Genau dann hören die meisten auf, sie zu pflegen.",
        },
        {
          type: "p",
          text: `Ottos [Bewerbungs-Tracker](${SEO_PATHS.applicationTracker}) hält dieselben Informationen auf einem Board fest, mit dem Lebenslauf, den du geschickt hast, und einer Erinnerung zum Nachfassen. Ein kostenloses Konto verfolgt ${TRACKER_LIMITS.free} Bewerbung. ${PLANS.pro.name} verfolgt bis zu ${TRACKER_LIMITS.pro.toLocaleString("de")} und aktualisiert sich aus deinen Bewerbungs-E-Mails: Du leitest sie mit einem Gmail-Filter an deine eigene Otto-Adresse weiter, und eine E-Mail „Vielen Dank für Ihre Bewerbung“ fügt die Stelle hinzu, während eine Einladung zum Gespräch sie weiterschiebt ([Pläne ansehen](/pricing)).`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Bevor deine nächste Bewerbung in die Tabelle kommt, prüf die Lebenslauf-Version, die du schickst, mit dem kostenlosen Lebenslauf-Check. Er zeigt, welchen Text Bewerbersoftware aus deiner Datei holt.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Gibt es eine Excel-Version dieses Trackers?",
      answer:
        "Dieselben Teile funktionieren in Excel. Füge die Spalten in A1 ein und nimm Text in Spalten, leg das Drop-down mit der Datenüberprüfung an und füge die Farbregel über Bedingte Formatierung mit einer Formel hinzu.",
    },
    {
      question: "Welche Spalten sollte eine Bewerbungsübersicht haben?",
      answer:
        "Mindestens Unternehmen, Stelle, Link, Bewerbungsdatum, Status und Nachfass-Datum. Lebenslauf-Version und Bewerbersystem lohnen sich zusätzlich: Sie sagen dir, welche Datei der Recruiter gesehen hat und wie du den Status im Portal liest.",
    },
    {
      question: "Wann sollte ich nach einer Bewerbung nachfragen?",
      answer:
        "Etwa eine Woche nach der Bewerbung ist ein üblicher Zeitpunkt, um nachzuhaken, deshalb zählt die Formel sieben Tage dazu. Pass sie an, und frag ein- oder zweimal nach, nicht öfter.",
    },
    {
      question: "Soll ich Stellen eintragen, auf die ich mich noch nicht beworben habe?",
      answer:
        "Ja, mit dem Status Gemerkt. So bleibt der Link zur Anzeige erhalten, und du kannst die Woche planen. Lösch beim Wochen-Check die gemerkten Zeilen, gegen die du dich entschieden hast.",
    },
    {
      question: "Kann ich das als Nachweis für die Agentur für Arbeit nutzen?",
      answer:
        "Es deckt das meiste ab, was solche Nachweise verlangen, aber jede Behörde und jedes Land hat eigene Regeln. Prüf, was bei dir verlangt wird, und ergänze fehlende Spalten, etwa wie du dich beworben hast.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "workday-application-status",
    "tailor-resume-with-chatgpt",
    "instant-rejection-knockout-questions",
  ],
};

export default article;
