import type { Messages } from "..";
import type { Translation } from "../../types";

// Product and tool pages (resume builder, tracker), in German.
export default {
  common: {
    breadcrumb: "Brotkrümelnavigation",
    home: "Startseite",
    howItWorks: "So funktioniert’s",
    questions: "Fragen",
    keepReading: "Weiterlesen",
    seePlan: "Sieh dir an, was {pro} bietet",
    trialFor: "{headline} für {price}.",
    checkButtons: { match: "Lebenslauf mit Job abgleichen", check: "Lebenslauf prüfen" },
  },
  related: {
    examples: {
      title: "Lebenslauf-Beispiele",
      text: "{count} vollständige Beispiele nach Beruf, jeweils mit stärkeren Zeilen, Fähigkeiten und häufigen Fehlern.",
    },
    templates: {
      title: "Lebenslauf-Vorlagen",
      text: "{count} Formate, jedes einspaltig mit echtem Text. {free} sind kostenlos.",
    },
    jobMatch: {
      title: "Job-Abgleich",
      text: "Füge deinen Lebenslauf und eine Stellenanzeige ein und sieh, welche ihrer Fähigkeiten du zeigst. Kostenlos, ohne Anmeldung.",
    },
    ats: {
      title: "ATS-Ratgeber",
      text: "Infos mit Quellen zu {count} Bewerbermanagementsystemen: wie sie Dateien lesen, Bewerbende filtern und mit KI sortieren.",
    },
    compare: {
      title: "Otto Sensei im Vergleich",
      text: "Wie sich Otto von {names} unterscheidet, laut den eigenen Seiten der Produkte.",
    },
    tracker: {
      title: "Bewerbungstracker",
      text: "Deine Bewerbungen auf einem Board, mit dem Lebenslauf, den du geschickt hast, Erinnerungen zum Nachfassen und Interviewterminen.",
    },
  },
  builder: {
    meta: {
      title: "Kostenloser Lebenslauf-Generator mit KI und ATS-Check",
      description:
        "Erstelle deinen Lebenslauf kostenlos: neu oder aus einer Datei. Sieh den Text, den Bewerbermanagementsysteme lesen, verbessere schwache Zeilen mit Ottos KI-Hilfe und lade ein sauberes PDF herunter.",
    },
    crumb: "Lebenslauf-Generator",
    eyebrow: "Kostenloser Lebenslauf-Generator",
    title: "Ein Lebenslauf-Generator,",
    titleEm: "der zeigt, was Software liest.",
    intro:
      "Starte mit einer Datei, einer leeren Seite oder einem Beispiel. Otto prüft jede Zeile und zeigt den Text, den Bewerbermanagementsysteme aus deiner Datei ziehen, und das PDF lädst du kostenlos herunter.",
    action: "Lebenslauf erstellen",
    seeExamples: "Beispiele ansehen",
    stepsTitle: "Wie Otto einen Lebenslauf erstellt und prüft",
    stepsIntro:
      "Fünf Schritte im Studio. Du kannst nach jedem aufhören; dein Lebenslauf wird dabei laufend in deinem Browser gespeichert.",
    steps: {
      start: {
        title: "Starte mit dem, was du hast",
        text: "Lade eine PDF- oder Word-Datei hoch, importiere deinen LinkedIn-Datenexport oder eine JSON-Resume-Datei, starte mit einer leeren Seite oder öffne eines der <link>Lebenslauf-Beispiele</link>. Mit {pro} schreibt „Mit Otto erstellen“ einen ersten Entwurf aus ein paar Antworten zu deinen Jobs.",
      },
      read: {
        title: "Sieh, was Bewerbermanagementsysteme lesen",
        text: "Die Recruiter-Ansicht zeigt den Text, den ein Bewerbermanagementsystem aus deiner Datei zieht, in Lesereihenfolge, mit klaren Prüfungen für Kontaktdaten, Überschriften, Spalten, Tabellen, Icons, Datumsangaben und Länge. Zu jedem Problem gibt es den Grund.",
      },
      fix: {
        title: "Schwache Zeilen mit Otto verbessern",
        text: "Ottos Zeilenprüfung markiert Zeilen, die wie Aufgabenbeschreibungen klingen, kein Ergebnis nennen oder auf Floskeln setzen. Bitte ihn, eine zu verbessern, dann fragt er zuerst nach der fehlenden Angabe und schreibt die Zeile aus deiner Antwort. Du übernimmst, bearbeitest oder überspringst jeden Vorschlag. {free} enthält {fixes} Zeilenkorrekturen pro Monat.",
      },
      match: {
        title: "Mit einem Job abgleichen",
        text: "Füge eine Stellenanzeige oder ihren Link ein und sieh, welche Fähigkeiten sie nennt, welche dein Lebenslauf zeigt und welche fehlen. Der <link>Job-Abgleich</link> funktioniert ohne Anmeldung. Melde dich an, und Otto passt eine Kopie deines Lebenslaufs an die Anzeige an.",
      },
      download: {
        title: "Ein sauberes PDF herunterladen",
        text: "Wähle ein Format und Letter- oder A4-Papier, dann lade herunter. Jedes Format ist eine Spalte mit echtem Text, getestet, indem das PDF zurückgelesen wird. {freeFormats} sind kostenlos, ohne Download-Limit; die anderen {proFormats} Formate und Word-Downloads gibt es mit {pro}.",
      },
    },
    plans: {
      title: "Was kostenlos ist und was {pro} dazu bringt",
      intro:
        "Preise in US-Dollar. Es können Steuern anfallen. {max} kostet {price} pro Monat für mehr Hilfe von Otto jeden Monat.",
      freeCta: "Lebenslauf erstellen",
      freeNote: "Keine Karte nötig",
      paidCta: "{pro} und {max} ansehen",
      cancelAnytime: "Jederzeit kündbar",
    },
    audiencesTitle: "Für wen es ist",
    audiences: {
      newGrads: {
        title: "Berufseinsteiger und Studierende",
        text: "Setz die Ausbildung an den Anfang, beschreibe Projekte wie Jobs und bleib bei einer Seite. Das <link>Beispiel für Berufseinsteiger</link> zeigt den Aufbau für einen B.Tech oder jeden anderen Abschluss, und Prüfen und PDFs kosten nichts.",
      },
      changing: {
        title: "Jobwechsel",
        text: "Lade den Lebenslauf hoch, den du hast. Die Recruiter-Ansicht zeigt, was du zuerst verbessern solltest, und der Job-Abgleich zeigt, welche Fähigkeiten der nächste Job verlangt, die dein Lebenslauf noch nicht zeigt.",
      },
      abroad: {
        title: "Bewerbungen im Ausland",
        text: "Wähle Letter-Papier für die USA und Kanada und A4 für die meisten anderen Länder. Lass Foto, Geburtsdatum und Familienstand weg, und gib Geldbeträge in der Währung des Arbeitgebers an.",
      },
      many: {
        title: "Bewerbungen auf viele Jobs",
        text: "{pro} speichert eine angepasste Kopie für jeden Job, schreibt Anschreiben und Antworten auf Bewerbungsfragen und verfolgt bis zu {tracked} Bewerbungen mit Erinnerungen zum Nachfassen.",
      },
    },
    indiaTitle: "Lebensläufe für Jobs in Indien",
    indiaIntro:
      "CTC (das Jahresgehalt), Kündigungsfrist, Naukri und die Biodata-Gewohnheiten alter Vorlagen: wohin was gehört und was du weglassen solltest.",
    india: {
      ctc: {
        title: "Lass das CTC aus dem Lebenslauf",
        text: "Recruiter fragen nach dem aktuellen und dem erwarteten CTC im Bewerbungsformular, in deinem Naukri-Profil oder beim ersten Anruf. Lass es im Lebenslauf weg, dann passt ein Lebenslauf für jede Bewerbung. Mit {pro} lässt Otto eine Lücke für dich frei, wenn er eine Antwort auf eine Gehaltsfrage entwirft.",
      },
      notice: {
        title: "Nenne deine Kündigungsfrist, wo danach gefragt wird",
        text: "Gib sie im Bewerbungsformular oder in deinem Begleitschreiben an, nicht unter deinem Namen. Otto rät sie nie: Mit {pro} bekommt eine entworfene Antwort, die deine Kündigungsfrist braucht, eine Lücke in Klammern, die du ausfüllst.",
      },
      naukri: {
        title: "Erzähl auf Naukri dieselbe Geschichte",
        text: "Lade das PDF, das du hier herunterlädst, in dein Naukri-Profil hoch, und nutze dort denselben Jobtitel und dieselben Kernkompetenzen wie im Lebenslauf. Ein Recruiter, der dich dort findet, sieht dann zweimal dieselbe Geschichte.",
      },
      biodata: {
        title: "Lass die alten Biodata-Angaben weg",
        text: "Foto, Geburtsdatum, Familienstand, Name des Vaters und eine unterschriebene Erklärung stammen aus alten Vorlagen. Die meisten Arbeitgeber verlangen sie nicht, und Ottos Formate haben keinen Platz für ein Foto.",
      },
      marks: {
        title: "Zeig Noten, solange sie zählen",
        text: "Für Berufseinsteiger zählen CGPA und die Noten der 12. Klasse (Class XII) noch, weil viele Stellen auf dem Campus und für Trainees eine Mindestnote setzen. Nach ein paar Jahren im Beruf reichen Abschluss und Hochschule.",
      },
    },
    examplesTitle: "Starte mit einem Beispiel",
    examplesIntro:
      "Jedes ist ein vollständiger Lebenslauf, den du im Studio öffnen und zu deinem eigenen machen kannst. <link>Alle {count} Beispiele ansehen</link>.",
    faq: {
      free: {
        question: "Ist dieser Lebenslauf-Generator wirklich kostenlos?",
        answer:
          "Ja. Einen Lebenslauf zu erstellen, zu prüfen und als PDF herunterzuladen ist kostenlos, in den Formaten {freeFormats}, ohne Download-Limit und ohne Karte. {free} enthält außerdem {fixes} Zeilenkorrekturen und {tailors} angepasste Versionen pro Monat von Otto. {pro} kostet {price} pro Monat für mehr Anpassungen, Anschreiben, alle Formate und Word-Downloads.",
      },
      ai: {
        question: "Ist das ein KI-Lebenslauf-Generator?",
        answer:
          "Ja, mit bewussten Grenzen. Ottos KI verbessert Zeilen, passt Lebensläufe an und schreibt Anschreiben, aber nur aus Fakten, die du ihm gibst: Er fragt nach Zahlen, statt sie zu erfinden, und du bestätigst jede Änderung. Die Recruiter-Ansicht und die Zeilenprüfung sind einfache Regeln, keine KI.",
      },
      ats: {
        question: "Kommt mein Lebenslauf durch ein ATS?",
        answer:
          "Das kann niemand versprechen, weil jeder Arbeitgeber sein Bewerbermanagementsystem anders einrichtet. Otto zeigt dir den Text, den ein System aus deiner Datei zieht, und markiert, was oft schiefgeht, etwa Spalten, Tabellen, Icons und Textfelder. Die <link>ATS-Ratgeber</link> zeigen, was gängige Systeme bekanntermaßen tun.",
      },
      newGrads: {
        question: "Eignet er sich für Berufseinsteiger?",
        answer:
          "Ja. Starte mit dem Beispiel für Berufseinsteiger oder einer leeren Seite, setz die Ausbildung an den Anfang und bleib bei einer Seite. {freeFormats} sind beide kostenlos und passen zu einem ersten Lebenslauf.",
      },
      ctc: {
        question: "Sollte ich CTC und Kündigungsfrist in meinen Lebenslauf schreiben?",
        answer:
          "Nein. Nenne sie, wenn ein Bewerbungsformular, ein Recruiter oder dein Naukri-Profil danach fragt. Ein Lebenslauf ohne sie funktioniert für jede Bewerbung, und die Zahlen ändern sich öfter als deine Arbeit.",
      },
      signUp: {
        question: "Muss ich mich registrieren?",
        answer:
          "Nicht zum Erstellen, Prüfen oder Herunterladen: Dein Lebenslauf wird in deinem Browser gespeichert. Ein kostenloses Konto sichert ihn und schaltet Ottos {fixes} Zeilenkorrekturen pro Monat frei. Melde dich mit Google oder einem Code per E-Mail an, ohne Passwort.",
      },
      paper: {
        question: "Letter oder A4?",
        answer:
          "Beides gibt es. Wähle Letter für Jobs in den USA und Kanada und A4 für Indien, Großbritannien, Europa und die meisten anderen Länder. Deine Texte bleiben in beiden Fällen gleich.",
      },
      word: {
        question: "Kann ich meinen Lebenslauf als Word-Datei herunterladen?",
        answer:
          "Word-Downloads (.docx) gibt es mit {pro}. Bei {free} sind Downloads PDFs, so viele du willst. <link>Preise ansehen</link>.",
      },
    },
    closing: {
      otto: "Otto, der Otter, liest einen Lebenslauf",
      title: "Erstellen, prüfen, herunterladen.",
      cta: "Lebenslauf erstellen",
      note: "Kostenlos und ohne Konto.",
    },
  },
  tracker: {
    meta: {
      title: "Bewerbungstracker mit Updates per E-Mail",
      description:
        "Verfolge jede Bewerbung auf einem Board, mit dem Lebenslauf, den du geschickt hast, Erinnerungen zum Nachfassen und Interviewterminen. Bei {pro} aktualisiert es sich aus deinen Jobmails.",
    },
    crumb: "Bewerbungstracker",
    eyebrow: "Bewerbungstracker",
    title: "Ein Bewerbungstracker,",
    titleEm: "der mit deinem Postfach Schritt hält.",
    action: "Bewerbungen verfolgen",
    planNote:
      "{free} verfolgt bis zu {freeApplications}, {pro} bringt Updates aus deinen Jobmails, und {max} verfolgt bis zu {maxApplications}.",
    applications: { one: "{count} Bewerbung", other: "{count} Bewerbungen" },
    check: {
      title: "Schick einen Lebenslauf, der gut lesbar ist",
      text: "Bevor du die nächste Bewerbung einträgst, sieh nach, welche Fähigkeiten aus der Anzeige dein Lebenslauf zeigt und was Bewerbermanagementsysteme aus deiner Datei lesen. Beide Prüfungen sind kostenlos.",
    },
    closing: {
      title: "Jede Bewerbung, auf einem Board.",
      art: "Otto, der Otter, liest eine Bewerbung",
    },
    intro:
      "Trag jeden Job, auf den du dich bewirbst, auf einem Board ein, mit dem Lebenslauf, den du geschickt hast, einer Erinnerung zum Nachfassen und dem Interviewtermin. Bei {pro} verschieben deine Jobmails jede Karte für dich.",
    featuresTitle: "Was der Tracker für dich festhält",
    features: {
      board: {
        title: "Ein Board, von „Zu bewerben“ bis „Angebot“",
        text: "Gespeicherte Jobs warten unter „Zu bewerben“. Zieh jede Karte nach „Beworben“, „Interviews“ und „Angebot“, sobald du Rückmeldung bekommst, und nach „Abgeschlossen“, wenn es vorbei ist.",
      },
      resume: {
        title: "Der Lebenslauf, den du geschickt hast",
        text: "Jede Bewerbung speichert den Lebenslauf oder die angepasste Kopie, die du geschickt hast, damit du weißt, was dort gelesen wurde. Wenn du ein paar verschickt hast, siehst du, welche Version dir Interviews bringt.",
      },
      reminders: {
        title: "Erinnerungen zum Nachfassen",
        text: "Otto erinnert dich {followUp} Tage nach deiner Bewerbung ans Nachfassen, oder nach den Tagen, die du wählst. Schieb eine Erinnerung um {snooze} Tage auf oder erledige sie. Nach einem Interview setzt er eine für {afterInterview} Werktage später.",
      },
      interviews: {
        title: "Interviewtermine",
        text: "Trag Tag und Uhrzeit des Interviews ein, und Otto erinnert dich am Morgen in der Glocke daran.",
      },
      emails: {
        title: "Updates aus deinen Jobmails ({pro})",
        text: "Hol dir deine eigene Otto-Adresse und richte einen Gmail-Filter ein, der Jobmails dorthin weiterleitet. Eine Mail „Vielen Dank für Ihre Bewerbung“ legt den Job unter „Beworben“ ab, und eine Intervieweinladung verschiebt ihn mit Termin nach „Interviews“.",
      },
      rules: {
        title: "Nach Regeln gelesen, sparsam gespeichert",
        text: "Otto liest jede weitergeleitete E-Mail mit festen Regeln, nicht mit KI. Er behält die Domain des Absenders, den Betreff und was er gefunden hat, und verwirft den Rest. Mails, die er nicht verifizieren kann, warten darauf, dass du sie prüfst.",
      },
    },
    steps: {
      add: {
        title: "Bewerbung hinzufügen",
        text: "Gib Unternehmen, Jobtitel und Link ein oder markiere einen gespeicherten Job als beworben. Wähle den Lebenslauf, den du geschickt hast.",
      },
      move: {
        title: "Weiterschieben",
        text: "Zieh die Karte weiter, sobald du Rückmeldung bekommst, und trag Interviewtermin und Notizen ein. Bei {pro} erledigen das deine Jobmails für dich.",
      },
      followUp: {
        title: "Rechtzeitig nachfassen",
        text: "Wenn eine Erinnerung fällig ist, fass nach, schieb sie auf oder markiere den Job als „keine Antwort“. Bei {pro} schreibt Otto die Nachfass-Nachricht aus deinem Lebenslauf und dem Job.",
      },
    },
    faq: {
      free: {
        question: "Ist der Bewerbungstracker kostenlos?",
        answer:
          "Ja. {free} verfolgt bis zu {freeApplications} mit Erinnerungen zum Nachfassen. {pro} bringt Updates aus deinen Jobmails, und {max} verfolgt bis zu {maxApplications}. {pro} kostet {price} pro Monat.",
      },
      email: {
        question: "Wie aktualisiert er sich aus meinen E-Mails?",
        answer:
          "Bei {pro} wählst du einen Namen für deine eigene Otto-Adresse, fügst sie in den Weiterleitungseinstellungen von Gmail hinzu, bestätigst, dass es dein Gmail ist, und richtest dann einen Filter für Jobmails ein. Das dauert ein paar Minuten und endet mit einer Test-Mail. Danach verschiebt jede Jobmail ihre Karte oder wartet darauf, dass du sie prüfst.",
      },
      privacy: {
        question: "Liest Otto alle meine E-Mails?",
        answer:
          "Nein. Nur die E-Mails, die dein Gmail-Filter weiterleitet, erreichen Otto. Er liest jede mit festen Regeln, nicht mit KI, behält die Domain des Absenders, den Betreff und was er darin gefunden hat, etwa Unternehmen, Jobtitel und Interviewtermin, und verwirft den Rest. Diese Einträge werden nach sechs Monaten gelöscht. Die <link>Datenschutzerklärung</link> enthält die Details.",
      },
      wrong: {
        question: "Was, wenn Otto eine E-Mail falsch liest?",
        answer:
          "Mach jede Änderung in der Liste der E-Mails, die Otto gelesen hat, rückgängig. Wenn er nicht verifizieren kann, wer eine E-Mail geschickt hat, bewegt sich nichts, bis du sie prüfst.",
      },
      versions: {
        question: "Kann ich sehen, welcher Lebenslauf Interviews bringt?",
        answer:
          "Ja. Jede Bewerbung speichert den Lebenslauf, den du geschickt hast, also zählt das Board die Interviews und Angebote jeder Version. Sobald zwei Versionen jeweils {minForRate} oder mehr Bewerbungen haben, vergleicht Otto ihre Interviewquoten.",
      },
    },
  },
} satisfies Translation<Messages["product"]>;
