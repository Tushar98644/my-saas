import type { Messages } from "..";
import type { Translation } from "../../types";

// The free resume checker page and its tool, in German (du); each check's own words are in file-checks.ts.
export default {
  meta: {
    title: "Kostenloser Lebenslauf-Check: was Bewerbersoftware sieht",
    description:
      "Lade deinen Lebenslauf als PDF oder Word hoch: Sieh, welchen Text Bewerbersoftware liest und welche Prüfungen er besteht. Ohne Konto, ohne E-Mail.",
  },
  toolName: "Lebenslauf-Check von {brand}",
  eyebrow: "Kostenlos. Ohne Konto, ohne E-Mail",
  title: "Kostenloser Lebenslauf-Check:",
  titleEm: "sieh, wie Bewerbersoftware deine Datei liest",
  intro:
    "Lade deinen Lebenslauf als PDF oder Word-Datei hoch. Der Check holt den Text so heraus wie die meisten Bewerbersysteme und macht {count} Prüfungen an der Datei. Jede ist bestanden, geht besser oder muss behoben werden. Keine Gesamtnote.",
  tool: {
    label: "Wähle deine Lebenslauf-Datei zum Prüfen",
    drop: "Zieh deinen Lebenslauf hierher oder klick, um ihn auszuwählen",
    formats: "PDF oder Word (.docx), bis {size} und {pages} Seiten",
    reading: "{name} wird geprüft …",
    kept: "Deine Datei geht an unseren Server, damit ihr Text gelesen werden kann, wird mit festen Regeln geprüft, nicht mit KI, und dann verworfen. Wir speichern sie nicht.",
    failed:
      "Beim Prüfen dieser Datei ist etwas schiefgelaufen. Versuch es in einer Minute noch einmal.",
    limited: "Du hast die kostenlosen Prüfungen für heute aufgebraucht",
    report: {
      title: "Was Bewerbersoftware in {name} sieht",
      again: "Andere Datei prüfen",
    },
    builder: {
      title: "Behebe, was der Check gefunden hat",
      body: "Das kostenlose Studio liest diese Datei und zeigt diese Prüfungen neben deinem Lebenslauf. Verbessere Zeilen selbst oder mit Otto ({fixes} Zeilenkorrekturen pro Monat kostenlos) und lade dann ein sauberes PDF herunter. Außerdem zeigt es offene Jobs, die zu diesem Lebenslauf passen, ganz ohne Konto.",
      cta: "Im Studio beheben",
      failed:
        "Das Studio hat sich nicht geöffnet. Prüf deine Verbindung und versuch es noch einmal.",
    },
  },
  checks: {
    title: "Was der Check prüft",
    intro:
      "{count} Prüfungen an der Datei selbst, dieselben, die das Studio bei jedem Upload macht. Jede sagt, was sie gefunden hat und wie du es behebst.",
  },
  faqTitle: "Fragen zum Check",
  faq: {
    looksAt: {
      question: "Was prüft der Check?",
      answer:
        "Die Datei selbst: ob Bewerbersoftware ihren Text herausholen kann, ob er deine E-Mail-Adresse und Telefonnummer im Haupttext findet, nicht nur in Kopf- oder Fußzeile, ob klare Abschnittsüberschriften da sind und ob Spalten, Tabellen, Textfelder, Bilder oder Symbolzeichen stören. Außerdem schaut er auf das Datumsformat, die Länge und die Aufzählungspunkte.",
    },
    noScore: {
      question: "Warum gibt es keine Punktzahl?",
      answer:
        "Eine einzelne Zahl würde mehr behaupten, als eine Dateiprüfung weiß. Jedes Bewerbermanagementsystem liest und bewertet Lebensläufe auf seine Art. Deshalb zeigt dir der Check jede Prüfung und den gelesenen Text und überlässt das Urteil dir. Einen Match-Score von 0 bis 100 für eine Stellenanzeige, mit jedem Punkt erklärt, gibt dir der kostenlose Job-Abgleich.",
    },
    readText: {
      question: "Was ist „Was das ATS liest“?",
      answer:
        "Der Text, den der Check aus deiner Datei geholt hat, Zeile für Zeile, in der Reihenfolge, in der er ihn gelesen hat. Die meisten Bewerbermanagementsysteme holen Text ganz ähnlich heraus, auch wenn echte Systeme sich etwas unterscheiden. Fehlt dort etwas oder steht es an der falschen Stelle, lohnt es sich, das zu beheben.",
    },
    stored: {
      question: "Wird meine Datei gespeichert?",
      answer:
        "Nein. Deine Datei geht an unseren Server, damit ihr Text gelesen werden kann, wird mit festen Regeln geprüft, nicht mit KI, und dann verworfen. Wir notieren nur Angaben wie Größe und Seitenzahl, damit der Dienst läuft. Du brauchst weder Konto noch E-Mail.",
    },
    free: {
      question: "Ist das wirklich kostenlos?",
      answer:
        "Ja. Kein Konto, keine E-Mail, keine Karte. Damit es für alle kostenlos bleibt, kann ein Gerät bis zu {checks} Dateien am Tag prüfen.",
    },
    files: {
      question: "Welche Dateien kann er lesen?",
      answer:
        "PDF- und Word-Dateien (.docx) bis {size} und {pages} Seiten. Ein gescanntes PDF oder ein Foto eines Lebenslaufs hat keinen Text, den Bewerbersoftware lesen kann, und der Check sagt dir das.",
    },
    jobMatch: {
      question: "Vergleicht er meinen Lebenslauf mit einer Stellenanzeige?",
      answer:
        "Nein, er prüft die Datei. Welche Fähigkeiten eine Anzeige nennt und welche dein Lebenslauf zeigt, siehst du mit dem kostenlosen <link>Job-Abgleich</link>.",
    },
    next: {
      question: "Was passiert nach dem Check?",
      answer:
        "Nichts, außer du willst es. „Im Studio beheben“ öffnet das kostenlose Studio mit deiner Datei. Dort verbesserst du Zeilen selbst oder mit Otto und lädst ein sauberes PDF herunter. Otto findet außerdem jeden Tag Jobs, die zu deinem Lebenslauf passen. Sieh dir an, <link>was Pro bietet</link>.",
    },
  },
  closing: {
    otto: "Otto, der Otter, liest einen Lebenslauf",
    title: "Lebenslauf fertig? Finde Jobs, die dazu passen.",
    cta: "Jobs ansehen, die zu deinem Lebenslauf passen",
    note: "Otto findet jeden Tag Jobs, die zu deinem Lebenslauf passen.",
  },
} satisfies Translation<Messages["resumeChecker"]>;
