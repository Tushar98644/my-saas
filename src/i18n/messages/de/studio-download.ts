import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  empty: "Noch nichts zum Herunterladen",
  previewLabel: "PDF-Vorschau",
  previewTitle: "Vorschau deines Lebenslauf-PDFs",
  quoted: "„{text}“",
  otto: {
    ready: "Dein PDF ist fertig. Kostenlos, wie immer.",
    checking: "Ich prüfe dein neues PDF so, wie es ein Bewerbermanagementsystem tun würde.",
    puttingTogether: "Ich setze dein PDF zusammen. Einen Moment.",
    noProblems: "Keine Probleme. Das Bewerbermanagementsystem kann jede Zeile lesen.",
    problemsLeft: {
      one: "Noch {count} Problem. Die Liste zeigt, wie du es behebst.",
      other: "Noch {count} Probleme. Die Liste zeigt, wie du sie behebst.",
    },
    cleanThrough: "Vorher keine Probleme, jetzt auch keine. Sauber von vorn bis hinten.",
    before: { one: "Vorher: {count} Problem.", other: "Vorher: {count} Probleme." },
    afterNone: "{before} Jetzt: keins. Das Bewerbermanagementsystem kann jede Zeile lesen.",
    afterBetter: "{before} Jetzt: {after}. Besser, ein bisschen bleibt noch zu tun.",
    afterSame: "{before} Jetzt: {after}. Schauen wir uns den Rest an.",
  },
  design: {
    title: "Gestaltung",
    description:
      "Wird mit diesem Lebenslauf gespeichert. Das Bewerbermanagementsystem liest jede Wahl gleich.",
    changedLook: "Aussehen geändert",
    color: "Farbe",
    colorHint: "Färbt Überschriften und Linien. Alles andere bleibt schwarz.",
    formatColor: "Die der Vorlage",
    accents: {
      ink: "Tinte",
      forest: "Wald",
      navy: "Marine",
      burgundy: "Bordeaux",
      slate: "Schiefer",
    },
    font: "Schrift",
    fonts: { sans: "Serifenlos", serif: "Mit Serifen" },
    spacing: "Abstand",
    densities: { normal: "Standard", compact: "Kompakt" },
    pageSize: "Seitenformat",
    pageSizeHint: "US-Letter für die USA und Kanada, A4 fast überall sonst.",
    letter: "US-Letter",
  },
  format: {
    legend: "Vorlage",
    clean: "Jede Vorlage lässt sich von Bewerbermanagementsystemen sauber lesen.",
    proFormat: "{format} ist eine Pro-Vorlage, deshalb wird dein Download in {fallback} erstellt.",
    putsHigher: "{format} stellt {sections} weiter nach oben.",
    moveIt: "Nach oben",
    moveThem: "Alle nach oben",
  },
  pdf: {
    pill: "Wird aktualisiert",
    title: "Dein PDF",
    notMade: "Noch nicht erstellt.",
    puttingTogether: "Wird zusammengesetzt.",
    characters: "Ein paar Zeichen sehen anders aus",
    charactersNote:
      "Die PDF-Schriften können {chars} nicht darstellen, daher wurden sie durch ähnliche ersetzt oder weggelassen. Prüf, ob dein Name und deine Links noch richtig aussehen.",
    charactersMore:
      "Die PDF-Schriften können {chars} und ein paar weitere nicht darstellen, daher wurden sie durch ähnliche ersetzt oder weggelassen. Prüf, ob dein Name und deine Links noch richtig aussehen.",
    failed: "Dein PDF ist nicht entstanden",
    failedNote:
      "Beim Erstellen ist etwas schiefgegangen. Dein Lebenslauf ist in diesem Browser sicher.",
    tryAgain: "Erneut versuchen",
    download: "PDF herunterladen, kostenlos",
    updating: "PDF wird aktualisiert",
    making: "PDF wird erstellt",
    more: "Weitere Wege zum Speichern oder Teilen",
  },
  menu: {
    word: "Als Word herunterladen",
    wordBuilding: "Word-Datei wird erstellt",
    wordHint: "Öffnet sich in Word oder Google Docs",
    copyText: "Reinen Text kopieren",
    copyTextHint: "Für Bewerbungsformulare",
    preview: "Vorschau",
    previewHint: "Öffnet das PDF in einem neuen Tab",
    previewWaiting: "Sobald dein PDF fertig ist",
  },
  plainText: {
    see: "Reinen Text ansehen",
    label: "Dein Lebenslauf als reiner Text",
    copied: "Kopiert",
    copiedNote: "Füg ihn in jedes Bewerbungsformular ein.",
    failed: "Kopieren nicht möglich",
    failedNote: "Öffne „Reinen Text ansehen“ unter dem Download-Button und kopiere ihn von dort.",
  },
  word: {
    failed: "Deine Word-Datei ist nicht entstanden",
    failedNote: "Versuch es erneut oder lade stattdessen das PDF herunter.",
  },
  fit: {
    title: "Auf eine Seite bringen",
    checking: "Länge wird geprüft.",
    fits: "Er passt jetzt auf eine Seite.",
    runsTo: "Er hat {pages} Seiten.",
    failed: "Das konnte ich gerade nicht versuchen. Dein Lebenslauf ist unverändert.",
    nothing:
      "Sonst lässt sich nichts gefahrlos ausblenden: Jeder Eintrag behält seine erste Zeile, und Zeilen, die der Job verlangt, bleiben. Kürze das Profil oder blende unter Zeilen korrigieren einen Abschnitt aus.",
    hidingFits: {
      one: "Wenn du {count} Zeile ausblendest, passt er auf eine Seite. Ausgeblendete Zeilen bleiben in deinem Lebenslauf, du kannst sie wieder zeigen.",
      other:
        "Wenn du {count} Zeilen ausblendest, passt er auf eine Seite. Ausgeblendete Zeilen bleiben in deinem Lebenslauf, du kannst sie wieder zeigen.",
    },
    evenAll:
      "Selbst wenn alle {count} ausgeblendet sind, bleibt es mehr als eine Seite. Wähl aus, was weg soll, oder kürze das Profil.",
    hide: { one: "{count} Zeile ausblenden", other: "{count} Zeilen ausblenden" },
    notNow: "Nicht jetzt",
    hidden: {
      one: "{count} Zeile ausgeblendet. Sie bleibt in deinem Lebenslauf.",
      other: "{count} Zeilen ausgeblendet. Sie bleiben in deinem Lebenslauf.",
    },
    showAgain: "Wieder zeigen",
    findMore: "Mehr Zeilen finden",
    undoTighten: "Engeren Abstand zurücknehmen",
    tightenFirst:
      "Zuerst ein engerer Abstand: etwa 10 % weniger Platz, gleicher Text, gleiche Schriftgröße.",
    tighten: "Abstand verringern",
    notEnough:
      "Der engere Abstand hat nicht ganz gereicht. Otto kann die schwächsten Zeilen zum Ausblenden auswählen.",
    canPick:
      "Otto kann die schwächsten Zeilen zum Ausblenden auswählen. Du entscheidest, bevor sich etwas ändert.",
    finding: "Zeilen werden gesucht",
    find: "Zeilen zum Ausblenden finden",
    offTarget: "Nichts, was der Job verlangt",
    later: "Weiter unten in der Liste",
    offerTighten:
      "Er rutscht knapp auf Seite 2. Mit engerem Abstand passt er auf eine Seite, ohne dass ein Wort wegfällt.",
    offerHide: {
      one: "Er rutscht knapp auf Seite 2. Wenn du {count} schwache Zeile ausblendest, passt er auf eine Seite. Ausgeblendete Zeilen bleiben in deinem Lebenslauf.",
      other:
        "Er rutscht knapp auf Seite 2. Wenn du {count} schwache Zeilen ausblendest, passt er auf eine Seite. Ausgeblendete Zeilen bleiben in deinem Lebenslauf.",
    },
    updating: "Dein PDF wird aktualisiert.",
    stillOver: "Immer noch etwas mehr als eine Seite.",
    onePageTighter: "Jetzt auf einer Seite, mit engerem Abstand.",
    onePageHidden: {
      one: "Jetzt auf einer Seite. {count} Zeile ausgeblendet, noch in deinem Lebenslauf.",
      other: "Jetzt auf einer Seite. {count} Zeilen ausgeblendet, noch in deinem Lebenslauf.",
    },
    undo: "Rückgängig",
    history: {
      tightened: "Abstand verringert",
      spacingBack: "Abstand zurückgesetzt",
      hid: "Zeilen für eine Seite ausgeblendet",
      showed: "Ausgeblendete Zeilen gezeigt",
    },
  },
  send: {
    title: "Bevor du ihn abschickst",
    software: "Was das Bewerbermanagementsystem liest",
    recruiter: "Was einem Recruiter auffallen könnte",
    allClear: "Daten, Tool-Namen, Firmennamen und Lücken sind alle in Ordnung.",
    toLook: {
      one: "{count} Punkt zum Ansehen, bevor du ihn abschickst.",
      other: "{count} Punkte zum Ansehen, bevor du ihn abschickst.",
    },
    fix: "Korrigieren",
    correct: "Das stimmt so",
    showMore: "{count} weitere zeigen",
    showOk: {
      one: "{count} als richtig markierten Eintrag zeigen",
      other: "{count} als richtig markierte Einträge zeigen",
    },
  },
  sendItems: {
    places: {
      name: "Dein Name",
      headline: "Berufsbezeichnung",
      email: "E-Mail",
      phone: "Telefon",
      location: "Ort",
      links: "Links",
      summary: "Profil",
      at: "{title} bei {company}",
      aJob: "Ein Job",
      aProject: "Ein Projekt",
      aSchool: "Eine Ausbildung",
      skills: "Kenntnisse",
      aCertification: "Ein Zertifikat",
      extra: "Zusätzlicher Abschnitt",
      letter: "Anschreiben",
    },
    blank: {
      title: "Platzhalter stehen gelassen",
      message:
        "„{blank}“ sieht nach einem Platzhalter aus. Setz das echte Detail ein oder nimm es raus.",
    },
    company: {
      title: "Name einer anderen Firma",
      message: "Nennt {name}, aber diese Kopie ist für {company}.",
    },
    backwards: {
      title: "Daten in falscher Reihenfolge",
      message: "{dates} endet, bevor es anfängt. Vielleicht ist eins der Daten ein Tippfehler.",
    },
    future: {
      title: "Datum in der Zukunft",
      job: "{date} ist noch nicht passiert. Wenn der Job noch läuft, schreib „heute“.",
      certification:
        "{date} ist noch nicht passiert. Wenn du noch daran arbeitest, schreib „voraussichtlich“.",
    },
    overlap: {
      title: "Daten überschneiden sich",
      message:
        "Überschneidet sich {span} lang mit {place}. Für einen Nebenjob okay, sonst prüf die Daten.",
    },
    tool: {
      title: "Genannt, bevor es das gab",
      job: "{tool} gibt es erst seit {released}, also nach dem Ende dieses Jobs ({dates}).",
      course:
        "{tool} gibt es erst seit {released}, also nach dem Ende dieser Ausbildung ({dates}).",
    },
    copied: {
      title: "Aus der Stellenanzeige kopiert",
      message:
        "{count} Wörter am Stück stimmen mit der Anzeige überein. Sag es mit deinen eigenen Worten.",
    },
    months: { one: "{count} Monat", other: "{count} Monate" },
    years: { one: "{count} Jahr", other: "{count} Jahre" },
    yearsAndMonths: "{years} und {months}",
  },
  check: {
    checking: "Dein PDF wird geprüft.",
    checkedProblems: {
      one: "Geprüft: {count} Problem für das Bewerbermanagementsystem.",
      other: "Geprüft: {count} Probleme für das Bewerbermanagementsystem.",
    },
    checkedClean: "Geprüft: Das Bewerbermanagementsystem liest jede Zeile.",
    failed: "Ich konnte dein PDF gerade nicht prüfen. Versuch es in einer Minute erneut.",
    tryAgain: "Erneut versuchen",
    reading: "Dein PDF wird gelesen wie von einem Bewerbermanagementsystem.",
    soon: "Ich lese dein PDF, sobald es erstellt ist.",
    see: "Sieh dir an, wie das Bewerbermanagementsystem diese Fassung liest.",
    check: "Dieses PDF prüfen",
    before: "Vorher",
    after: "Jetzt",
    problem: "Problem",
    problems: "Probleme",
    problemsIn: {
      one: "{count} Problem für das Bewerbermanagementsystem in diesem PDF.",
      other: "{count} Probleme für das Bewerbermanagementsystem in diesem PDF.",
    },
    worthALook: {
      one: "Das Bewerbermanagementsystem liest jede Zeile. {count} Punkt zum Ansehen.",
      other: "Das Bewerbermanagementsystem liest jede Zeile. {count} Punkte zum Ansehen.",
    },
    allPassed: "Das Bewerbermanagementsystem liest jede Zeile. Alle {count} Prüfungen bestanden.",
  },
  letter: {
    title: "Anschreiben",
    description: "Mit dieser Kopie gespeichert, in derselben Vorlage wie der Lebenslauf.",
    download: "Anschreiben herunterladen",
    copy: "Kopieren",
    see: "Anschreiben ansehen",
    failed: "Dein PDF ist nicht entstanden",
    failedNote: "Versuch es erneut oder kopiere das Anschreiben.",
  },
  openJob: {
    open: "Stelle zum Bewerben öffnen",
    again: "Stelle erneut öffnen",
    appliedAt: "Bei {company} beworben?",
    applied: "Auf diese Stelle beworben?",
    logIt: "Trag es ein, und ich erinnere dich ans Nachfassen.",
  },
  next: {
    title: "Als Nächstes: ein Job, an den er geht",
    description:
      "Pass ihn an eine Stellenanzeige an oder sieh dir offene Jobs an, die zu diesem Lebenslauf passen.",
    tailor: "An einen Job anpassen",
    jobs: "Passende Jobs ansehen",
  },
  application: {
    yours: "Deine Bewerbung",
    sent: "Abgeschickt?",
    titleAt: "{title} bei {company}",
    letterKept: "Das Anschreiben wird mit ihr aufbewahrt.",
    lettersJoin: "Anschreiben, die du für diesen Job schreibst, kommen dazu.",
    log: "Trag {job} ein, wenn du ihn abschickst.",
    thisJob: "diesen Job",
    letterGoes: "Das Anschreiben dieser Kopie geht mit.",
    remind: "Ich erinnere dich ans Nachfassen.",
    openIt: ": diese Bewerbung öffnen",
    everything: "Alles zu diesem Job ansehen",
    writeLetter: "Anschreiben schreiben",
  },
} satisfies Translation<Messages["studioDownload"]>;
