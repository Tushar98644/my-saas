import type { Messages } from "..";
import type { Translation } from "../../types";

// The home page's hero, product window, open-jobs strip and Works-with marquee, in German.
export default {
  announce: {
    tag: "Neu",
    text: "<b>Wische</b> durch deine passenden Jobs",
  },
  title: { line1: "Jobsuche,", line2: "die Spaß macht." },
  sub: "Wische nach rechts bei Jobs, die zu deinem Lebenslauf passen. Otto passt Lebenslauf und Anschreiben für jedes Ja an und füllt die Bewerbung aus. <b>Jede Entscheidung dauert Sekunden.</b>",
  cta: {
    add: "Lebenslauf hinzufügen",
    continueWith: "Weiter mit {title}",
    extension: "Chrome-Erweiterung holen",
  },
  assure: {
    card: "Keine Karte nötig",
    direct: "Jobs direkt von den Karriereseiten der Unternehmen",
    submit: "Auf Absenden drückst immer du",
    mcp: "Funktioniert in Claude und ChatGPT (MCP)",
  },
  tabs: {
    label: "Otto bei der Arbeit sehen",
    long: { jobs: "Passende Jobs", chrome: "Otto für Chrome" },
    short: { jobs: "Jobs", chrome: "Chrome" },
  },
  sample: {
    data: "Beispieldaten",
    tag: "Beispiel",
    site: "Beispielseite",
    form: "Beispielformular",
  },
  // The app's own sidebar words (dashboard nav), so the sample screens match the app.
  app: {
    newResume: "Neuer Lebenslauf",
    nav: {
      home: "Start",
      resumes: "Lebensläufe",
      jobs: "Jobs",
      applications: "Bewerbungen",
    },
  },
  jobs: {
    northwind: {
      title: "Senior-Produktdesigner",
      place: "London · Hybrid",
      why: "Verlangt Designsysteme, wie deine letzte Stelle.",
    },
    fabrikam: {
      title: "Produktdesigner, Zahlungen",
      place: "Remote (GB)",
      why: "Dieselbe Art von Rolle wie deine.",
    },
    tailspin: {
      title: "UX-Designer, Wachstum",
      place: "London · Vor Ort",
      why: "Sucht Nutzerforschung, die dein Lebenslauf zeigt.",
    },
  },
  match: {
    strong: "Starker Treffer",
    good: "Guter Treffer",
  },
  jobsView: {
    sr: "Beispiel für Ottos Jobseite: Jobs, sortiert für den Lebenslauf, jeweils mit dem Grund, warum sie passen, als Liste neben einer Karte.",
    eyebrow: "Deine Treffer",
    open: "{count} offene Jobs",
    updated: "aktualisiert am {date}",
    ranked: "Für deinen Lebenslauf sortiert",
    title: "Jobs",
    lede: "Offene Stellen von Karriereseiten der Firmen, sortiert danach, wie gut jede zu deinem Lebenslauf passt.",
    cards: "Karten",
    swipe: {
      sr: "Beispiel-Kartenstapel: drei Beispieljobs zum Überspringen oder Speichern, einer nach dem anderen.",
      hint: "Ziehe die Karte oder tippe auf einen Button.",
      pass: "Überspringen",
      save: "Speichern",
      stampYes: "INTERESSIERT",
      stampNo: "WEITER",
      picks: "Deine Auswahl",
      picksEmpty: "Wische nach rechts, und der Job landet hier, bereit zum Anpassen.",
      done: "Das war das Beispiel. Lade deinen Lebenslauf hoch und wische durch deine echten Treffer.",
      again: "Nochmal",
      left: "Noch {count}",
    },
    map: "Karte",
    found: "<b>Ich habe 6 Jobs gefunden, die zu deinem Lebenslauf passen.</b> 6 sind heute neu.",
    looking: "Du suchst:",
    chips: {
      level: "Senior",
      field: "Produktdesigner",
      place: "London oder remote",
    },
    tailor: "Lebenslauf anpassen",
    save: "Speichern",
  },
  chrome: {
    sr: "Beispiel für ein Bewerbungsformular auf {site}, das Otto für Chrome aus einem angepassten Lebenslauf und gespeicherten Antworten ausfüllt. Die Visumsfrage wartet auf dich, und Otto drückt nie auf Absenden.",
    nav: { careers: "Karriere", teams: "Teams", life: "Leben bei {company}" },
    kicker: "Design · London · Hybrid",
    apply: "Jetzt bewerben",
    fields: {
      name: "Vollständiger Name",
      email: "E-Mail",
      resume: "Lebenslauf",
      visa: "Brauchst du ein Visum, um im Vereinigten Königreich zu arbeiten?",
      select: "Auswählen…",
      why: "Warum möchtest du hier arbeiten?",
    },
    needs: "Braucht dich",
    answer:
      "Bei meiner Checkout-Arbeit bei {before} ging es um Designsysteme, die mitwachsen, und genau dafür stellt {company} ein",
    fromSaved: "Aus deinen gespeicherten Antworten",
    submit: "Bewerbung absenden",
    onlyYou: "Das drückst nur du",
    filling: "<b>Otto füllt dieses Formular aus.</b> Prüfe jede Antwort, bevor du absendest.",
    steps: {
      contact: "Kontaktdaten",
      resume: "Angepasster Lebenslauf",
      links: "Links",
      answers: "Gespeicherte Antworten",
      visa: "Visumsfrage",
      review: "Deine Prüfung",
    },
    never: "<b>Otto drückt nie auf Absenden.</b> Hier hält es an und wartet auf dich.",
  },
  phone: {
    jobs: {
      sr: "Beispiel für Ottos Jobseite: Jobs, sortiert für den Lebenslauf, jeweils mit dem Grund, warum sie passen.",
    },
    chrome: {
      sr: "Beispiel für ein Bewerbungsformular auf {site}, das Otto für Chrome ausfüllt. Die Visumsfrage wartet auf dich, und auf Absenden drückst nur du.",
      lede: "<b>Von Otto ausgefüllt.</b> Auf Absenden drückst nur du.",
      why: "Warum {company}",
      saved: "Gespeicherte Antwort",
    },
  },
  proof: {
    region: "Offene Jobs und wo Otto arbeitet",
    label: "Offene Jobs, die Otto für dich sortieren kann",
    count: "{count} offene Jobs",
    source: "Aus unserer Jobliste",
    updated: "· aktualisiert am {date}",
    worksWith: "Funktioniert mit",
    fillsOn: "Füllt Formulare aus auf",
    findFrom: "Jobs finden aus",
  },
  promises: {
    submit: {
      title: "Du drückst auf Absenden.",
      text: "Otto füllt Formulare aus und entwirft Nachrichten. Nichts geht raus, bevor du es sendest.",
    },
    deleted: {
      title: "Gelesen, dann gelöscht.",
      text: "Der kostenlose Check liest deine Datei und löscht sie dann.",
    },
    numbers: {
      title: "Keine erfundenen Zahlen.",
      text: "Braucht eine Zeile eine Zahl, fragt Otto dich nach der echten.",
    },
  },
  marquee: {
    lead: {
      sites: "Otto arbeitet auf <b>den Jobseiten, die du schon nutzt</b>",
      apps: "und in <b>den KI-Apps, mit denen du chattest</b>.",
    },
    label: "Seiten und Apps, mit denen Otto funktioniert",
    kinds: {
      fills: "Füllt Formulare",
      inside: "Läuft darin",
      matches: "Zeigt Treffer",
      source: "Jobquelle",
    },
  },
} satisfies Translation<Messages["homeHero"]>;
