import type { Messages } from "..";
import type { Translation } from "../../types";

// The Tools page, in German.
export default {
  h1: "Kostenlose Tools für deine Jobsuche",
  lede: "Wobei brauchst du Hilfe? Diese {count} Tools gehen ohne Konto, außer es steht etwas anderes dabei.",
  find: "Tool finden",
  findHint: "Tool finden, zum Beispiel Betrug oder Gehalt",
  kinds: "Arten von Tools",
  all: "Alle",
  found: {
    one: "{count} Tool gefunden",
    other: "{count} Tools gefunden",
  },
  start: "Fang mit einem davon an",
  add: "Du gibst",
  get: "Du bekommst",
  none: "Kein Tool passt zu „{words}“.",
  noneIn: "Kein Tool passt zu „{words}“ in „{kind}“.",
  lookAll: "In allen Tools suchen",
  tryThese: "Versuch eins dieser Wörter:",
  try: {
    resume: "Lebenslauf",
    pay: "Gehalt",
    letter: "Kündigung",
    scam: "Betrug",
  },
  showAll: "Alle {count} Tools zeigen",
  note: {
    account: "Kostenloses Konto",
    accountPro: "Kostenloses Konto, mehr mit Pro",
    pro: "Kostenlos, mehr mit Pro",
  },
  group: {
    resume: {
      short: "Mein Lebenslauf",
      title: "Bring deinen Lebenslauf in Form",
    },
    job: {
      short: "Ein Job",
      title: "Prüf einen Job oder ein Unternehmen",
    },
    pay: {
      short: "Mein Gehalt",
      title: "Rund um dein Gehalt",
    },
    apply: {
      short: "Bewerben",
      title: "Bewerben und nachfassen",
    },
    leave: {
      short: "Kündigen",
      title: "Richtig kündigen",
    },
  },
  tools: {
    resumeChecker: {
      name: "Lebenslauf-Check",
      text: "Lade deinen Lebenslauf hoch. Sieh den Text, den Bewerbersoftware liest, und was du verbessern solltest.",
      find: "ats cv prüfen bewerten analyse",
    },
    lineChecker: {
      name: "Zeilen-Check für den Lebenslauf",
      text: "Füg deine Zeilen ein. Sieh, welche schwach, vage oder zu lang sind.",
      find: "stichpunkte cv satz grammatik",
    },
    aiCheck: {
      name: "Klingt mein Lebenslauf nach KI?",
      text: "Füg deinen Lebenslauf ein. Sieh, was klingt, als hätte es ein Chatbot geschrieben.",
      find: "chatgpt detektor cv roboter",
    },
    resumeBuilder: {
      name: "Lebenslauf-Editor",
      text: "Starte mit einer Datei oder einer leeren Seite. Lade ein sauberes PDF herunter.",
      find: "cv erstellen schreiben neu",
    },
    resumeTemplates: {
      name: "Lebenslauf-Vorlagen",
      text: "Wähl ein Format. Setz deinen Lebenslauf ein und lade ein PDF herunter.",
      find: "cv design layout format muster",
    },
    resumeExamples: {
      name: "Lebenslauf-Beispiele",
      text: "Wähl deinen Beruf. Lies einen ganzen Lebenslauf und fang damit an.",
      find: "cv muster ideen",
    },
    jobMatch: {
      name: "Job-Abgleich",
      text: "Füg deinen Lebenslauf und eine Stellenanzeige ein. Sieh, welche Fähigkeiten passen.",
      find: "schlüsselwörter ats match cv",
    },
    scamCheck: {
      name: "Ist dieser Job ein Betrug?",
      text: "Füg eine Stellenanzeige oder eine Nachricht ein. Sieh die Warnzeichen falscher Jobs.",
      find: "fake abzocke recruiter telegram whatsapp sicher",
    },
    jobPostChecker: {
      name: "Stellenanzeigen-Check",
      text: "Füg eine Stellenanzeige ein. Sieh, wie sie im Vergleich zu ähnlichen offenen Jobs abschneidet.",
      find: "anforderungen erfahrung beschreibung",
    },
    whoIsHiring: {
      name: "Wer einstellt",
      text: "Nenn in Claude oder ChatGPT eine Rolle oder Fähigkeit. Sieh, wer einstellt.",
      find: "firmen arbeitgeber unternehmen",
    },
    salaries: {
      name: "Gehälter nach Beruf",
      text: "Wähl Beruf, Stufe und Land. Sieh, was offene Jobs zahlen.",
      find: "lohn verdienst vergleichen geld",
    },
    salaryCalculator: {
      name: "Stundenlohn-Rechner",
      text: "Gib dein Gehalt ein. Sieh es pro Stunde, Tag, Woche, Monat und Jahr.",
      find: "gehalt stündlich monatlich umrechnen geld",
    },
    extension: {
      name: "Otto für Chrome",
      text: "Öffne eine Stellenanzeige. Sieh dort, wie gut du passt. Mit Pro füllt Otto das Formular aus.",
      find: "erweiterung browser ausfüllen bewerbung formular",
    },
    tracker: {
      name: "Bewerbungstracker",
      text: "Füg die Jobs hinzu, auf die du dich beworben hast. Sieh alle auf einem Board.",
      find: "tabelle status liste ordnen",
    },
    interviewEmails: {
      name: "E-Mails nach dem Gespräch",
      text: "Mach ein paar Angaben. Kopier ein Dankeschön, eine Nachfrage oder eine Statusanfrage.",
      find: "brief nachricht recruiter vorstellungsgespräch",
    },
    aiApps: {
      name: "Jobsuche in Claude und ChatGPT",
      text: "Füg Otto Jobs deiner KI-App hinzu. Frag sie nach offenen Jobs.",
      find: "mcp konnektor assistent ki",
    },
    resignationLetter: {
      name: "Kündigungsschreiben",
      text: "Mach ein paar Angaben. Kopier ein kurzes, höfliches Schreiben.",
      find: "kündigung gehen verlassen e-mail",
    },
    twoWeeksNotice: {
      name: "Kündigungsschreiben mit Frist",
      text: "Mach ein paar Angaben. Kopier ein Schreiben mit zwei Wochen Frist.",
      find: "kündigung gehen verlassen e-mail",
    },
    noticePeriod: {
      name: "Kündigungsfrist-Rechner",
      text: "Gib den Tag deiner Kündigung ein. Sieh deinen letzten Arbeitstag.",
      find: "kündigung gehen datum",
    },
  },
  lead: {
    resumeChecker: {
      add: "Deinen Lebenslauf als PDF oder Word-Datei",
      get: "13 Prüfungen, was zu verbessern ist und den Text, den Bewerbersoftware liest",
      action: "Lebenslauf prüfen",
    },
    jobMatch: {
      add: "Deinen Lebenslauf und eine Stellenanzeige",
      get: "Einen Wert bis 100 und die Fähigkeiten, die fehlen",
      action: "Passung prüfen",
    },
    scamCheck: {
      add: "Eine Stellenanzeige, ein Angebot oder eine Nachricht",
      get: "Die Warnzeichen darin und was du als Nächstes prüfst",
      action: "Auf Betrug prüfen",
    },
  },
  preview: {
    resume: {
      readable: "Text ist lesbar",
      email: "E-Mail-Adresse gefunden",
      column: "Eine Spalte",
      short: "Sehr wenig Text",
    },
    match: {
      score: "<b>{score}</b> von 100",
      must: "Unverzichtbar",
      found: "{count} von {total}",
      add: "Copywriting ergänzen, falls genutzt",
    },
    scam: {
      text: "Du bist eingestellt, <b>ohne Vorstellungsgespräch</b>. Schreib unserer Personalleitung <b>auf Telegram</b>. Wir werden dir <b>einen Scheck schicken</b>, damit du deine Ausstattung kaufen kannst.",
      flags: "3 Warnzeichen",
    },
  },
  ai: {
    pick: "Deine App",
    copy: "Kopieren",
    copied: "Kopiert",
    cantCopy: "Kopieren nicht möglich",
    selectText: "Markier den Text im Feld und kopier ihn von dort.",
    example: "Ein Beispiel",
    ask: "Finde Remote-Jobs in der Pflege in Deutschland",
    answer: "Hier sind 3 offene Jobs.",
    place: "Remote, Deutschland",
    open: "Job öffnen",
    jobs: {
      one: "Pflegefachkraft",
      two: "Pflegeberatung am Telefon",
      three: "Case Management",
    },
  },
} satisfies Translation<Messages["boardTools"]>;
