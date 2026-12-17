import type { Messages } from "..";
import type { Translation } from "../../types";

// The home page, in German.
export default {
  meta: {
    title: "Jobsuche, die Spaß macht: wischen, anpassen, bewerben",
    description:
      "Wische durch Jobs, die zu deinem Lebenslauf passen, täglich neu. Sag Ja, und Otto passt Lebenslauf und Anschreiben an und füllt die Bewerbung aus.",
  },
  // The home page's Job Matches row and the two set-up steps.
  focus: {
    jobs: {
      eyebrow: "Passende Jobs",
      title: "Jobs, die zu deinem Lebenslauf passen,",
      dim: "jeden Tag neu gefunden.",
      body: "Otto liest jeden Tag die Karriereseiten der Unternehmen und sortiert die neuen Jobs nach deinem Lebenslauf, die besten zuerst. Bei jedem Treffer steht in einer Zeile, warum er passt.",
      count: "{count} offene Jobs, aktualisiert am {date}.",
      countOnly: "{count} offene Jobs.",
      points: {
        direct:
          "Von Karriereseiten der Unternehmen und öffentlichen Job-Feeds, mit Link zur Originalanzeige",
        reason: "Die besten zuerst, jeweils mit einem kurzen Grund",
        filters: "Deine Rolle, dein Level und dein Ort, oder nur remote",
      },
      link: "Meine passenden Jobs ansehen",
      browse: "Startup-Jobs ansehen",
      caption: "Die echte Jobs-Seite in Otto.",
    },
    setup: {
      eyebrow: "Einmal einrichten",
      title: "Zwei Schritte.",
      dim: "Dann sucht Otto für dich.",
      note: "{free} zeigt deine {matches} am besten passenden Jobs. Mit Otto ausfüllen gehört zu {pro} und {max}.",
      resume: {
        step: "Schritt 1",
        title: "Lebenslauf hinzufügen",
        body: "Lade eine PDF- oder Word-Datei hoch. Otto liest sie einmal und nutzt sie für jeden Treffer und jedes Formular.",
        alt: "Ottos erster Blick auf einen hochgeladenen Lebenslauf",
        link: "Lebenslauf hinzufügen",
      },
      extension: {
        step: "Schritt 2",
        title: "Otto für Chrome installieren",
        body: "Öffne eine Stellenanzeige und sieh, wie gut dein Lebenslauf passt. In der Bewerbung klickst du auf Mit Otto ausfüllen.",
        alt: "Otto für Chrome: Sieh, wie gut du zu einem Job passt, direkt dort, wo du ihn liest",
        link: "Chrome-Erweiterung holen",
      },
    },
  },
  cta: {
    check: "Lebenslauf hinzufügen",
    continueWith: "Weiter mit {title}",
  },
  hero: {
    title: "Deine ganze Jobsuche,",
    titleEm: "an <b>einem Ort</b>.",
    lead: "Behebe die Probleme mit Ottos Hilfe und sieh dann {count} offene Jobs, sortiert für dich.",
    leadNoCount:
      "Behebe die Probleme mit Ottos Hilfe und sieh dann offene Jobs, sortiert für dich.",
    screenAlt:
      "Ottos Check von Maya Chens Lebenslauf: zwei Warnungen zuerst, ein zweispaltiges Layout und ein Bild, jeweils mit Grund.",
    noSignup: "Kostenlos, ohne Anmeldung. Deine Datei wird gelesen und dann gelöscht.",
    another: "Oder <link>prüfe eine andere Datei</link>. Sie wird gelesen und dann gelöscht.",
    jobPost: "Du hast eine Stellenanzeige? <link>Prüfe, wie gut du passt</link>",
  },
  resume: {
    role: "Produktdesignerin",
    skills: { research: "Nutzerforschung", prototyping: "Prototyping" },
    languages: { english: "Englisch", spanish: "Spanisch" },
    jobs: {
      senior: {
        title: "Senior-Produktdesignerin",
        dates: "2021 – heute",
        bullet: "Checkout neu gestaltet. 18 % mehr Bestellungen.",
      },
      designer: {
        title: "Produktdesignerin",
        dates: "2018 – 2021",
        bullet: "Das Designsystem des Teams aufgebaut.",
      },
    },
  },
  upload: {
    opening: "{name} wird im Studio geöffnet.",
    oneFile: "Wähle immer nur eine Datei.",
    problems: {
      unsupported: "Dieser Dateityp wird nicht unterstützt.",
      unsupportedKinds:
        "Dieser Dateityp wird nicht unterstützt. Wähle eine Datei im Format {kinds}.",
      kinds: "{first} oder {last}",
      empty: "Diese Datei ist leer. Wähle eine andere.",
      tooBig: "Diese Datei ist zu groß. Das Limit liegt bei {limit}.",
    },
    drop: "Zieh deinen Lebenslauf hierher, um ihn zu prüfen",
    formats: "PDF oder Word (.docx), bis {size}",
  },
  how: {
    eyebrow: "So funktioniert’s",
    title: "Von der alten Datei zum sauberen PDF",
    intro: "Fünf Schritte. Du kannst nach jedem aufhören.",
    step: "Schritt {number} · {name}",
    steps: {
      upload: {
        name: "Hochladen",
        caption: "Zieh deine PDF- oder Word-Datei hinein oder fang bei null an.",
      },
      recruiterView: {
        name: "Recruiter-Ansicht",
        caption:
          "Sieh den Text, den Bewerbermanagementsysteme herausziehen, mit klaren Prüfungen und dem Grund für jede.",
      },
      fix: {
        name: "Zeilen mit Otto verbessern",
        caption:
          "Otto fragt nach der fehlenden Angabe und schreibt die Zeile dann aus deiner Antwort. Tipp sie ein oder sprich sie. Er erfindet nie Zahlen, und du übernimmst, bearbeitest oder überspringst jeden Vorschlag.",
      },
      tailor: {
        name: "An einen Job anpassen",
        caption:
          "Füge eine Stellenanzeige ein und sieh, welche Schlüsselwörter du hast und welche fehlen.",
      },
      download: {
        name: "Kostenloses PDF",
        caption:
          "Lade kostenlos ein sauberes PDF herunter und prüfe es dann noch einmal. Jedes Format liest sich von oben nach unten, mit Überschriften in eigenen Zeilen, auf Letter oder A4.",
      },
    },
    upload: { meta: "PDF · 1 Seite", reading: "Deine Datei wird gelesen" },
    checks: {
      meta: { one: "{count} Prüfung", other: "{count} Prüfungen" },
      items: {
        columns: {
          title: "Zweispaltiges Layout",
          detail: "Deine Fähigkeiten sind in deine Berufserfahrung gerutscht.",
        },
        icons: {
          title: "Icons in deiner Kontaktzeile",
          detail: "Sie werden zu wirren Zeichen. Einfache Wörter funktionieren besser.",
        },
        contact: {
          title: "E-Mail und Telefon gefunden",
          detail: "Recruiter können dich erreichen.",
        },
      },
    },
    fixer: {
      addNumber: "Zahl ergänzen",
      before: "Vorher: ",
      line: "Verantwortlich für die Betreuung der Social-Media-Konten",
      questions: "1 Frage",
      question: "Wie stark sind die Follower gewachsen?",
      you: "Du",
      saidOutLoud: "Laut gesagt",
      answer: "Sie haben sich in 6 Monaten verdreifacht. Ich habe jeden Tag kurze Videos gepostet.",
      looksGood: "Sieht gut aus",
      after: "Nachher: ",
      fixed: "Social-Media-Follower in 6 Monaten verdreifacht, durch tägliche Kurzvideos",
      updated: "Zeile aktualisiert",
    },
    tailor: {
      jobPost: "Stellenanzeige",
      jobTitle: "Senior Produktdesigner",
      onResume: "In deinem Lebenslauf",
      missing: "Fehlt",
      onlyIfTrue: "· nur ergänzen, wenn es stimmt",
      terms: { accessibility: "Barrierefreiheit", abTesting: "A/B-Tests" },
    },
    download: {
      before: "Vorher",
      beforeText: "Probleme in der alten Datei",
      after: "Nachher",
      afterText: "Probleme in deinem neuen PDF",
    },
  },
  jobs: {
    eyebrow: "Jobs · jeden Tag neu",
    title: "{count} offene Jobs, sortiert nach deinem Lebenslauf",
    titleNoCount: "Offene Jobs, sortiert nach deinem Lebenslauf",
    intro:
      "Otto liest jeden Tag die Karriereseiten von Unternehmen und zeigt dir nur Jobs in deinem Berufsfeld, die passendsten zuerst, jeweils mit einer klaren Begründung. Free zeigt deine besten {free}; Pro gleicht dich mit allen ab.",
    caption:
      "Die echte Jobs-Seite: Jemand aus dem Vertrieb mit einem Praktikum im digitalen Marketing wählt „Jede Marketing-Rolle“, und Otto sortiert Einstiegsjobs im Marketing nach SEO, Google Ads und HubSpot im Lebenslauf.",
    points: {
      matched: {
        title: "Deine Art von Arbeit, passend zu deinem Lebenslauf",
        text: "Otto versteht, was ein Jobtitel bedeutet. Als Software Engineer siehst du also Stellen als Backend Developer, aber keine aus Support oder Vertrieb. Jeder Job zeigt, was dein Lebenslauf hat und was ihm fehlt.",
      },
      visa: {
        title: "Visum und Arbeitserlaubnis, geprüft",
        text: "Bei Pro sagst du Otto, wo du arbeiten darfst: Stellen, die dich laut Anzeige nicht einstellen können, werden markiert, und ein Schalter blendet sie aus. Unternehmen auf den öffentlichen Sponsorenlisten für das US-H-1B-Visum und für Großbritannien sind entsprechend gekennzeichnet.",
      },
      role: {
        title: "Die Rolle, das Level und der Ort, die du willst",
        text: "Wähle eine Rolle, ein Level und einen Ort oder nur Remote. Zum Start leitet Otto sie aus deinem Lebenslauf ab.",
      },
      direct: {
        title: "Direkt vom Unternehmen",
        text: "Die Jobs kommen von den Karriereseiten der Unternehmen selbst und aus öffentlichen Job-Feeds in den USA, Großbritannien, Australien, Lateinamerika, Europa und mehr, jeden Tag neu gelesen. Jeder verlinkt auf die Originalanzeige.",
      },
    },
    link: "Meine passenden Jobs finden",
  },
  emailTracking: {
    eyebrow: "E-Mail-Tracking · Pro",
    title: "Deine Bewerbungen aktualisieren sich selbst",
    intro:
      "Bewerbungsmails sagen schon, wo jede Bewerbung steht. Leite sie einmalig an Otto weiter, und dein Board bleibt aktuell, ohne dass du eine einzige Karte verschiebst.",
    caption:
      "Das echte Board, während drei E-Mails ankommen: Das Dankeschön von Northwind fügt den Job hinzu, die Einladung von Brightloop verschiebt ihn mit Termin nach „Interviews“, und das Update von Acme schließt ihn ab.",
    points: {
      setup: {
        title: "Einmal einrichten, in Gmail",
        text: "Du bekommst deine eigene Otto-Adresse und einen Gmail-Filter, der nur Jobmails dorthin weiterleitet. Drei Schritte, ein paar Minuten, mit einem Test am Ende.",
      },
      board: {
        title: "Das Board bewegt sich von selbst",
        text: "Ein Dankeschön legt den Job unter „Beworben“ ab, eine Einladung zum Interview oder Test verschiebt ihn mit Termin nach „Interviews“, und Angebote und Absagen landen, wo sie hingehören. Eine Karte wandert nie zurück.",
      },
      rules: {
        title: "Nach Regeln gelesen, sparsam gespeichert",
        text: "Otto liest jede E-Mail mit festen Regeln, ohne KI, und behält nur die Domain des Absenders, den Betreff und was er gefunden hat. Mails, die er nicht verifizieren kann, warten für dich in der Liste „Bitte prüfen“.",
      },
    },
  },
  extension: {
    eyebrow: "Otto für Chrome",
    eyebrowSoon: "Otto für Chrome · bald verfügbar",
    title: "Schneller bewerben, direkt aus der Stellenanzeige",
    intro:
      "Sieh, wie gut du passt, bevor du die ganze Anzeige liest, speichere sie mit einem Klick auf deinem Board und lass Otto lange Bewerbungsformulare aus deinem Lebenslauf ausfüllen. Du prüfst jede Antwort und klickst selbst auf „Absenden“.",
    onPost: "In der Stellenanzeige",
    onForm: "Im Bewerbungsformular",
    points: {
      badge: {
        title: "Deine Passung direkt in der Anzeige",
        text: "Auf LinkedIn, Naukri und Karriereseiten von Unternehmen zeigt Ottos Badge, welche Fähigkeiten aus der Anzeige dein Lebenslauf hat und welche fehlen. Die Prüfung läuft in deinem Browser und schickt die Anzeige nirgendwohin.",
      },
      save: {
        title: "Im Tracker speichern",
        text: "„Speichern“ legt den Job unter „Zu bewerben“ auf deinem Bewerbungs-Board ab, mit einer Kopie der Anzeige, falls sie entfernt wird.",
      },
      tailor: {
        title: "„Anpassen“ und „Anschreiben“ aus der Anzeige",
        text: "Bei {plans} öffnet „Anpassen“ Otto mit deinem Lebenslauf, angepasst an diesen Job. Bei {letterPlans} öffnet „Anschreiben“ ihn mit einem Anschreiben dafür.",
      },
      fill: {
        title: "„Mit Otto ausfüllen“ in Bewerbungsformularen",
        text: "Bei {plans} füllt Otto Formulare von Greenhouse, Lever, Ashby und Workday aus deinem Lebenslauf und deinen gespeicherten Antworten aus. Du prüfst alles und klickst auf „Absenden“. Fragen zur Selbstauskunft oder Einwilligung füllt Otto nie aus.",
      },
    },
    post: {
      label:
        "Beispiel: Ottos Badge in der Ecke einer Stellenanzeige als {title}, mit {found} von {total} gefundenen Fähigkeiten; {missing} fehlt.",
      title: "Senior Produktdesigner (m/w/d)",
      where: "Remote, Europa",
      careers: "Karriere bei {company}",
      meta: "Stellenanzeige",
      about: "Über die Rolle",
      bring: "Was du mitbringst",
      found: "von <b>{total}</b> Fähigkeiten gefunden",
      missing: "Fehlt: <b>{skill}</b>",
      skill: "Barrierefreiheit",
      actions: { save: "Speichern", tailor: "Anpassen", letter: "Anschreiben" },
    },
    form: {
      label:
        "Beispiel: „Mit Otto ausfüllen“ im Bewerbungsformular von {company}, mit {filled} ausgefüllten Feldern, dem angehängten Lebenslauf, einer entworfenen Antwort auf „{question}“ und der Frage zum Geschlecht, die für dich frei bleibt.",
      window: "{company} · Bewerben",
      meta: "Bewerbungsformular",
      heading: "Auf diese Stelle bewerben",
      fields: {
        firstName: "Vorname",
        lastName: "Nachname",
        email: "E-Mail",
        company: "Aktuelles Unternehmen",
        portfolio: "Portfolio-Link",
      },
      resume: "Lebenslauf",
      question: "Warum {company}?",
      answer:
        "Mir gefällt, wie {company} komplexe Daten leicht lesbar macht, und ich würde dieselbe Sorgfalt in das Produkt einbringen, von der Recherche bis zum Prototyp.",
      draft: "Mit Otto entwerfen",
      selfId: "Freiwillige Selbstauskunft",
      gender: "Geschlecht",
      select: "Auswählen…",
      submit: "Bewerbung absenden",
      filled: "{count} Felder ausgefüllt und <b>{file}</b> angehängt.",
      leftForYou:
        "Für dich offen: 1 Frage zur Selbstauskunft oder Einwilligung. Die beantwortet Otto nie.",
      checkEvery:
        "Prüfe jede Antwort und klicke dann selbst auf „Absenden“. Otto schickt nie ein Formular ab.",
    },
    addToChrome: "Zu Chrome hinzufügen",
    newTab: "(öffnet in neuem Tab)",
    comingSoon: "Bald verfügbar",
    notInStore: "Noch nicht im Chrome Web Store.",
  },
  wontDo: {
    title: "Was Otto nicht tut",
    pledges: {
      score: {
        claim: "Eine Punktzahl erfinden.",
        reason: "Du bekommst klare Prüfungen mit Begründung, keine rätselhafte Zahl von 100.",
      },
      numbers: {
        claim: "Deine Zahlen erfinden.",
        reason:
          "Otto fragt nach deinen echten Zahlen und Ergebnissen, und du bestätigst jede Änderung.",
      },
      download: {
        claim: "Geld für den Download verlangen.",
        reason:
          "Bearbeite und lade so viele PDFs herunter, wie du willst. Keine Bezahlschranke beim letzten Schritt.",
      },
      file: {
        claim: "Deine Datei behalten.",
        reason:
          "Wir lesen deinen Upload, um den Text zu bekommen, und verwerfen ihn dann. Deine Lebensläufe bleiben in deinem Browser, außer du meldest dich an, um sie zu sichern. <link>So gehen wir mit Daten um</link>",
      },
    },
  },
  pricingTeaser: {
    eyebrow: "Preise",
    title: "Die Grundlagen sind kostenlos.",
    titleEm: "Mehr, wenn die Jobsuche Fahrt aufnimmt.",
    free: "<b>{plan}:</b> Prüfe, verbessere und lade {resumes} als PDF herunter, mit {fixes} Zeilenkorrekturen und {tailors} angepassten Versionen pro Monat von Otto.",
    pro: "<b>{plan}, {price} pro Monat:</b> mehr Anpassungen, Anschreiben, alle passenden Jobs, bis zu {resumes} und {applications}. {close}",
    resumes: { one: "{count} Lebenslauf", other: "{count} Lebensläufe" },
    trackedApplications: {
      one: "{count} verfolgte Bewerbung",
      other: "{count} verfolgte Bewerbungen",
    },
    trial: "Teste {days} Tage für {price}.",
    link: "Preise ansehen",
  },
  faq: {
    title: "Bevor du startest",
    applications: { one: "{count} Bewerbung", other: "{count} Bewerbungen" },
    items: {
      matches: {
        question: "Findet Otto Jobs, die zu meinem Lebenslauf passen?",
        answer:
          "Ja. Jeden Tag liest Otto offene Stellen auf den Karriereseiten von Unternehmen und in öffentlichen Job-Feeds und gleicht sie mit deinem Lebenslauf ab. Sie kommen einzeln als Karten: wische nach rechts, um einen Job zu speichern, nach links, um ihn zu überspringen, und Otto fragt nach dem Grund, damit er lernt, was du nicht willst. Free zeigt dir täglich deine {matches} passendsten Jobs; {pro} zeigt alle.",
      },
      apply: {
        question: "Bewirbt sich Otto für mich?",
        answer:
          "Nein, mit Absicht. Mit {pro} füllt Otto die Bewerbung mit deinem Lebenslauf direkt im Formular der Stelle aus und entwirft Antworten auf ihre Fragen. Du prüfst alles und klickst selbst auf Absenden, also geht nichts raus, was du nicht gelesen hast.",
      },
      free: {
        question: "Ist der Download wirklich kostenlos?",
        answer:
          "Ja. Bearbeiten, Recruiter-Prüfungen und PDF-Downloads sind kostenlos, ohne Bezahlschranke beim letzten Schritt, und Free enthält {fixes} Zeilenkorrekturen und {tailors} angepasste Versionen pro Monat mit Otto. Pro und Max bringen den Rest von Ottos KI-Hilfe, mehr Formate, mehr Lebensläufe und zusätzlich Word-Downloads.",
      },
      ats: {
        question: "Was ist ein ATS?",
        answer:
          "Ein Bewerbermanagementsystem (Applicant Tracking System): die Software, mit der die meisten Arbeitgeber Bewerbungen sammeln und sortieren. Es liest den Text in deiner Datei, und aufwendige Layouts können ihn durcheinanderbringen. Otto zeigt dir genau, was es liest.",
      },
      invent: {
        question: "Erfindet Otto Dinge in meinem Lebenslauf?",
        answer:
          "Nein. Otto fragt dich nach Fakten wie Zahlen und Ergebnissen und nutzt nur, was du ihm sagst. Du prüfst jede Änderung, bevor sie in deinen Lebenslauf kommt.",
      },
      talk: {
        question: "Kann ich sprechen statt tippen?",
        answer:
          "Ja. Die Felder, in die du für Otto schreibst, haben ein Mikrofon, auch bei Ottos Fragen, wenn er eine Zeile verbessert. Drück darauf und sprich, und drück noch einmal, wenn du fertig bist. Das funktioniert in jedem modernen Browser. In manchen Browsern wie Brave und Firefox musst du angemeldet sein. Otto behält nur den Text.",
      },
      account: {
        question: "Brauche ich ein Konto?",
        answer:
          "Nicht zum Prüfen, Bearbeiten oder Herunterladen. Backups, Ottos {fixes} Zeilenkorrekturen und {tailors} angepasste Versionen pro Monat brauchen ein kostenloses Konto: Melde dich mit Google oder einem 6-stelligen Code per E-Mail an, ohne Passwort. Der Rest von Ottos KI-Hilfe und die volle Liste passender Jobs (Free zeigt deine {matches} besten) gibt es mit {pro}. {trialHeadline}: {trialSentence}",
      },
      data: {
        question: "Wo werden meine Daten gespeichert?",
        answer:
          "Deine Lebensläufe werden in deinem Browser gespeichert. Wenn du dich anmeldest, speichern wir zusätzlich ein Backup, damit du sie auf jedem Gerät öffnen kannst. Hochgeladene Dateien lesen wir, um den Text zu bekommen, und verwerfen sie dann. Details stehen in unserer <link>Datenschutzerklärung</link>.",
      },
      cancel: {
        question: "Kann ich jederzeit kündigen?",
        answer:
          "Ja. Kündige deinen Tarif auf deiner Kontoseite, wann immer du willst. Du behältst ihn bis zum Ende des bezahlten Zeitraums und zahlst danach nichts mehr.",
      },
      anyJob: {
        question: "Funktioniert es für jeden Job?",
        answer:
          "Ja, vom ersten Job bis zu Senior-Rollen, in jedem Bereich. Das Anpassen funktioniert mit jeder Stellenanzeige, die du einfügst. Otto liest Lebensläufe auf Englisch am besten. Die <link>Lebenslauf-Beispiele</link> zeigen {count} Jobs, von Berufseinsteigern bis zum Vertrieb.",
      },
    },
  },
  finalCta: {
    otto: "Otto, der Otter, liest einen Lebenslauf",
    title: "Sieh, was die Software sieht.",
    note: "Prüfen und PDFs sind kostenlos. Pro und Max bringen mehr Hilfe von Otto.",
  },
} satisfies Translation<Messages["home"]>;
