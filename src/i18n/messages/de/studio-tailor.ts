import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cancel: "Abbrechen",
  stages: {
    reading: "Otto liest die Stellenanzeige.",
    comparing: "Otto vergleicht sie mit deinem Lebenslauf.",
    writing: "Otto schreibt deine angepassten Zeilen.",
    still: "Ich schreibe noch. Lange Anzeigen dauern etwas länger.",
  },
  otto: {
    intro:
      "Füg einen Link zur Stellenanzeige ein. Ich zeige, was sie verlangt und was du schon hast.",
    working:
      "Brille auf. Das dauert bis zu einer Minute. Du kannst diesen Schritt verlassen, ich mache weiter.",
    cancelled:
      "Gestoppt. Es kann trotzdem als 1 angepasste Fassung zählen, weil ich schon angefangen hatte.",
    screener: {
      noRequirements:
        "Ich habe in dieser Anzeige keine klaren Anforderungen gefunden. Eine vollständigere Anzeige funktioniert besser.",
      niceOnly:
        "Diese Anzeige nennt keine Muss-Anforderungen. Dein Lebenslauf zeigt {shown} von {total} Wunsch-Anforderungen.",
      oneProven: "Dein Lebenslauf belegt die eine Muss-Anforderung. Genau die prüfen Filter.",
      allProven:
        "Dein Lebenslauf belegt alle {total} Muss-Anforderungen. Filter prüfen sie einzeln.",
      noneProven:
        "Ich finde noch keine Belege für die {total} Muss-Anforderungen. Gehen wir sie durch.",
      someProven: {
        one: "Dein Lebenslauf belegt {proven} von {total} Muss-Anforderungen. Schauen wir uns die letzte an.",
        other:
          "Dein Lebenslauf belegt {proven} von {total} Muss-Anforderungen. Schauen wir uns die anderen {count} an.",
      },
    },
  },
  free: {
    otto: "Hier ist jede Kenntnis, die diese Anzeige nennt, und wo dein Lebenslauf sie zeigt.",
    usage:
      "Ohne Konto siehst du, welche Kenntnisse die Anzeige nennt und wo du sie zeigst. Ein kostenloses Konto hat {count} angepasste Versionen pro Monat.",
    title: "Lass Otto anpassen",
    missing: "Zeilen für Fehlendes",
    used: {
      one: "Du hast deine {count} kostenlose angepasste Fassung für diesen Monat genutzt.",
      other: "Du hast deine {count} kostenlosen angepassten Fassungen für diesen Monat genutzt.",
    },
    account: {
      one: "Ein kostenloses Konto hat {count} angepasste Fassung pro Monat.",
      other: "Ein kostenloses Konto hat {count} angepasste Fassungen pro Monat.",
    },
    signIn: "Anmelden",
  },
  left: "Noch {left} von {limit} angepassten Fassungen {period}.",
  pastedPost: "Die eingefügte Stellenanzeige",
  empty: "Füge zuerst einen Lebenslauf hinzu",
  bar: {
    label: "Der Job, für den du anpasst",
    change: "Job ändern",
    back: "Zurück zum Job",
  },
  backToResults: "Zurück zu den Ergebnissen",
  questions: {
    count: "Frage {n} von {total}",
    listed: "Du nennst {name}. Wo hast du es genutzt?",
    postSays: "In der Anzeige steht: {text}",
    yes: "Ja, hinzufügen",
    add: "Zeile hinzufügen",
    no: "Nein",
    skip: "Überspringen",
    done: "Mehr brauche ich nicht",
    doneNote: "Dein Lebenslauf ist fertig.",
    skipped: {
      one: "Du hast {count} Frage übersprungen.",
      other: "Du hast {count} Fragen übersprungen.",
    },
    again: "Beantworten",
    nothing: "Dein Lebenslauf zeigt schon, was dieser Job verlangt",
    unclear: "Diese Anzeige sagt nicht, was sie verlangt",
  },
  fit: {
    title: "Wie gut es passt",
    must: {
      one: "Dieser Job hat {count} Muss-Anforderung. Deine Arbeit belegt {proven}.",
      other: "Dieser Job hat {count} Muss-Anforderungen. Deine Arbeit belegt {proven}.",
    },
    nice: {
      one: "Dieser Job hat {count} Wunsch-Anforderung. Deine Arbeit belegt {proven}.",
      other: "Dieser Job hat {count} Wunsch-Anforderungen. Deine Arbeit belegt {proven}.",
    },
    skills: {
      one: "Dieser Job nennt {count} Kenntnis. Deine Arbeit belegt {proven}.",
      other: "Dieser Job nennt {count} Kenntnisse. Deine Arbeit belegt {proven}.",
    },
    on: "Belegt",
    listed: "Nur genannt",
    off: "Fehlt",
    notes: {
      on: "Eine Zeile deiner Arbeit zeigt es",
      listed: "In deiner Kenntnisliste, ohne Zeile dazu",
      off: "Nicht im Lebenslauf",
    },
    extra: "Von Vorteil",
    more: { one: "{count} weitere zeigen", other: "{count} weitere zeigen" },
  },
  copy: {
    title: "Dein Lebenslauf für diesen Job",
    bestFirst: "Beste Zeilen zuerst",
    summary: "Neues Profil",
    see: "Ansehen",
    hide: "Ausblenden",
    use: "Diesen Lebenslauf nutzen",
    note: "Dein Original bleibt gleich.",
    ready: "Dein Lebenslauf ist fertig",
    open: "Weiter zur Bewerbung",
    another: "Noch einen erstellen",
  },
  savedJobFailed: "Diese gespeicherte Stelle ließ sich nicht öffnen",
  errors: {
    signedOut: "Du wurdest abgemeldet. Melde dich erneut an, um weiterzumachen.",
    refused: "Mit dieser Anzeige kann ich nicht arbeiten. Füg nur die Stellenbeschreibung ein.",
    badPost:
      "Diese Anzeige ist nicht angekommen. Prüf, ob es die vollständige Anzeige ist, und versuch es erneut.",
  },
  row: {
    newLine: "Deine neue Zeile für den angepassten Lebenslauf",
    removeLine: "Zeile entfernen",
    showLine: "Zeile zeigen",
    unproven:
      "Diese Zeile kommt in den angepassten Lebenslauf, nennt aber {name} nicht, deshalb zählt ein Filter sie nicht.",
    staysOff: "Es bleibt aus deinem Lebenslauf raus.",
    changeAnswer: "Antwort ändern",
  },
  addLine: {
    where: "Wo hast du es gemacht?",
    what: "Was hast du gemacht?",
    whatHint: "Ein paar Worte reichen. Otto fügt nichts hinzu, was du nicht gesagt hast.",
    whatFirst: "Sag zuerst, wo und was du gemacht hast. Ein paar Worte reichen.",
    placeholder: "Zwei neue Kollegen in ihrem ersten Monat begleitet",
    placeholderWith: "Unsere Staging-Server mit {name} aufgesetzt",
    noTarget:
      "Füge zuerst unter Zeilen korrigieren einen Job oder ein Projekt hinzu und komm dann zurück, um diese Zeile hinzuzufügen.",
    write: "Zeile schreiben",
    useMine: "Meine Worte nehmen",
    cancel: "Abbrechen",
    usesFix: "Die Zeile zu schreiben kostet 1 Zeilenkorrektur.",
    newLine: "Deine neue Zeile",
    newLineHint: "Kommt in den angepassten Lebenslauf, unter {place}.",
    brackets: "Füll zuerst aus oder lösche, was in [Klammern] steht.",
    nameIt: "Nenn {name} in der Zeile, damit ein Filter es findet.",
    claimsMore:
      "Otto hat „{verb}“ geschrieben, das behauptet mehr, als du gesagt hast. Ändere es, wenn es nicht stimmt.",
    droppedHelp:
      "Du hast gesagt, dass du geholfen hast; diese Zeile klingt, als hättest du es allein gemacht. Ergänze es wieder, wenn das fairer ist.",
    add: "Zeile hinzufügen",
    back: "Zurück",
  },
  results: {
    label: "Ergebnisse der Anpassung",
    gone: "Dieser Lebenslauf ist weg",
    goneNote: "Wähl einen anderen und versuch es erneut.",
    tips: "Tipps für diesen Job",
    tipCount: { one: "{count} Tipp", other: "{count} Tipps" },
  },
  changes: {
    skills: {
      one: "Fügt {count} Kenntnis zu deinem Abschnitt Kenntnisse hinzu",
      other: "Fügt {count} Kenntnisse zu deinem Abschnitt Kenntnisse hinzu",
    },
    none: "Keine Änderungen ausgewählt. Deine Zeilen bleiben, wie sie sind.",
  },
  recent: {
    title: "Letzte Jobs",
    saved: "Gespeichert:",
    tailored: "Schon angepasst:",
    failed: "Dieser Job ließ sich nicht öffnen",
    failedNote: "Versuch es gleich noch mal.",
  },
  system: {
    uses: "Dieser Job nutzt {system}",
    howItReads: "wie es dich liest",
    notes: { one: "{count} Hinweis zu {system}", other: "{count} Hinweise zu {system}" },
    questions:
      "Fragen in diesem Formular, die so eingestellt werden können, dass sie dich automatisch ablehnen",
    required: "Pflichtfeld",
    yesNo: "Ja oder Nein",
    choices: "{count} Optionen",
    answerTruthfully:
      "Ich weiß nicht, welche dieser Arbeitgeber nutzt. Antworte ehrlich und jedes Mal gleich.",
  },
  kit: {
    title: "Anschreiben",
    letterWritten: "Anschreiben geschrieben",
  },
  letter: {
    title: "Anschreiben",
    words: "{count} Wörter",
    about:
      "Etwa 200 Wörter: die Rolle, deine passendsten Fakten und warum dieser Job. Nur aus deinem Lebenslauf.",
    check: "Prüf es, bevor du es abschickst",
    copy: "Kopieren",
    download: "PDF herunterladen",
    rewrite: "Neu schreiben",
    write: "Anschreiben schreiben",
    pdfFailed: "Dein PDF ist nicht entstanden",
    pdfFailedNote: "Versuch es erneut oder kopiere das Anschreiben.",
  },
  answers: {
    title: "Eine Bewerbungsfrage beantworten",
    question: "Die Frage",
    hint: "Aus deinem Lebenslauf und diesem Job. Prüf jeden Satz, bevor du ihn einfügst: Otto schickt nie etwas ab.",
    placeholder: "Warum willst du hier arbeiten?",
    whole: "Füg die ganze Frage aus dem Formular ein, etwa „Warum willst du hier arbeiten?“",
    draft: "Antwort entwerfen",
    remove: "Diese Antwort entfernen",
    copy: "Kopieren",
    words: "{count} Wörter",
  },
  reasons: {
    places: {
      at: "{title} bei {company}",
      line: "{place}, Zeile {number}",
      experience: "Berufserfahrung",
      project: "Projekt",
      education: "Ausbildung",
      jobTitle: "Jobtitel",
      certifications: "Zertifikate",
      summary: "Profil",
      skills: "Kenntnisse",
      skillsGroup: "Kenntnisse: {label}",
      headline: "Berufsbezeichnung",
    },
    problems: {
      duty: "liest sich wie eine Stellenbeschreibung",
      "no-result": "sagt nicht, was sich geändert hat",
      "weak-start": "fängt schwach an",
      "stock-phrase": "stützt sich auf eine Floskel",
      "first-person": "sagt ich oder wir",
      tense: "steht im Präsens, obwohl du den Job nicht mehr hast",
    },
    years: {
      one: " Die Anzeige verlangt {asked}+ Jahre; deine Jobdaten ergeben etwa {count} Jahr.",
      other: " Die Anzeige verlangt {asked}+ Jahre; deine Jobdaten ergeben etwa {count} Jahre.",
    },
    spelled:
      " Die Anzeige sagt „{term}“, deine Zeile sagt es anders. Manche Systeme suchen nur nach genauen Wörtern, also schreib auch einmal „{term}“.",
    added: "Deine neue Zeile zeigt es. Sie kommt in den angepassten Lebenslauf.",
    onlyIn: "Nur in {where}. Zeig es auch in einer Zeile darüber, was du gemacht hast.",
    onlyInPlaces: {
      jobTitle: "einem Jobtitel",
      certifications: "deinen Zertifikaten",
      education: "deiner Ausbildung",
      summary: "deinem Profil",
    },
    shownOutside: "Gezeigt {where}, nicht in einem Job.",
    outsidePlaces: {
      project: "in deinem Projekt {name}",
      education: "in deiner Ausbildung",
      other: "in {name}",
    },
    atWork: " Wenn du es im Job genutzt hast, schreib das bei diesem Job.",
    shownWithProblem: "Gezeigt bei {where}, aber diese Zeile {problem}.",
    shownAt: "Gezeigt in einer Zeile bei {where}.",
    declined: "Du hast gesagt, dass du es nicht hast.",
    otherForm:
      "Dein Lebenslauf sagt „{written}“, die Anzeige sagt „{asked}“. Die Stichwortsuche findet nur die getippte Form, also schreib einmal beide: „{both}“.",
    listed:
      "Nur in deiner {list}. Keine Jobzeile zeigt, dass du es genutzt hast, und Filter suchen es in dem, was du gemacht hast.",
    lists: {
      headline: "Berufsbezeichnung",
      skills: "Kenntnisliste",
      group: "Kenntnisliste ({group})",
    },
    missingMust: "Die Anzeige verlangt das, und nichts in deinem Lebenslauf sagt es bisher.",
    missingNice: "Ein Plus für diesen Job. Nichts in deinem Lebenslauf sagt es bisher.",
    lineNote: "Zeigt {names} ({kind}). {next}",
    lineKinds: { must: "eine Muss-Anforderung", nice: "eine Wunsch-Anforderung" },
    keepNearTop: "Lass sie weit oben.",
    fixFirst: {
      missing: {
        one: "{count} Muss-Anforderung fehlt in deinem Lebenslauf: {names}",
        other: "{count} Muss-Anforderungen fehlen in deinem Lebenslauf: {names}",
      },
      missingReason:
        "Wenn du es gemacht hast, sag wo. Wenn nicht, sag Nein, dann kommt nichts dazu.",
      listed: {
        one: "{count} Muss-Anforderung steht nur in deiner Kenntnisliste: {names}",
        other: "{count} Muss-Anforderungen stehen nur in deiner Kenntnisliste: {names}",
      },
      listedReason:
        "Filter suchen sie in einer Zeile darüber, was du gemacht hast. Zeig, wo du sie genutzt hast.",
      spelled: "Die Anzeige sagt „{asked}“, dein Lebenslauf sagt „{written}“",
      spelledReason:
        "Die Stichwortsuche findet nur die getippte Form. Schreib einmal beide: „{both}“.",
      weak: {
        one: "{count} Zeile mit einer Muss-Anforderung wirkt schwach",
        other: "{count} Zeilen mit Muss-Anforderungen wirken schwach",
      },
      title: "Deine Berufsbezeichnung nennt diesen Job nicht",
      noSummary: "Kein Profil ganz oben",
      summary: "Dein Profil geht nicht auf diesen Job ein",
    },
    headline: {
      must: "Belegte Muss-Anforderungen: {proven} von {total}",
      nice: "Wunsch-Anforderungen: {proven} von {total}",
      join: " · ",
    },
    title: {
      headline: "Deine Berufsbezeichnung passt zum Titel der Anzeige, „{title}“.",
      latest: "Dein letzter Jobtitel passt zum Titel der Anzeige, „{title}“.",
      missing:
        "Der Titel der Anzeige ist „{title}“. Wenn er zu dir passt, schreib ihn unter deinen Namen. Recruiter suchen nach Jobtiteln.",
      differs:
        "Der Titel der Anzeige ist „{title}“, deine Berufsbezeichnung sagt „{headline}“. Wenn der Job zu dir passt, nimm seinen Titel in deine Berufsbezeichnung oder dein Profil. Ändere nie den Titel eines früheren Jobs.",
    },
    summary: {
      missing:
        "Du hast kein Profil. Zwei Zeilen ganz oben, die diesen Job und deine beste Übereinstimmung nennen, helfen allen, die nur überfliegen.",
      names: "Dein Profil nennt {what}.",
      theTitle: "den Jobtitel",
      differs: "Dein Profil nennt weder diesen Job noch seine Muss-Anforderungen.",
      suggest: " Du zeigst {names} in deinen Zeilen; schreib es auch oben hin.",
    },
    targets: { aJob: "Ein Job", project: "Projekt: {name}", untitled: "ohne Titel" },
    asks: {
      used: "Hast du schon mit {term} gearbeitet?",
      experience: "Hast du Erfahrung mit {phrase}?",
    },
  },
  skip: {
    note: "Keinen Job im Kopf? Lade ihn so herunter, wie er ist.",
    action: "Weiter zu Herunterladen",
  },
} satisfies Translation<Messages["studioTailor"]>;
