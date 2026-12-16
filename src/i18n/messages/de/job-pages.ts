import type { Messages } from "..";
import type { Translation } from "../../types";

// Die öffentlichen Seiten mit Startup-Jobs (/startup-jobs) und Unternehmen (/companies), auf Deutsch.
export default {
  crumb: "Startup-Jobs",
  companiesCrumb: "Unternehmen",
  families: {
    engineering: "Technik und Entwicklung",
    data: "Daten und KI",
    design: "Design",
    product: "Produkt",
    marketing: "Marketing",
    sales: "Vertrieb",
    support: "Kundensupport",
    operations: "Betrieb",
    people: "Personal und Recruiting",
    finance: "Finanzen",
    legal: "Recht",
  },
  meta: {
    hubTitle: "Startup-Jobs: offene Stellen bei Startups, täglich geprüft",
    hubDescription: {
      one: "{count} offene Stelle bei einem Startup, von der eigenen Jobseite des Startups und täglich geprüft. Stöbere nach Bereich, Stadt, Remote und Y Combinator und bewirb dich in der Originalanzeige.",
      other:
        "{count} offene Stellen bei Startups, von der Jobseite jedes Startups und täglich geprüft. Stöbere nach Bereich, Stadt, Remote und Y Combinator und bewirb dich in der Originalanzeige.",
    },
    hubDescriptionNone:
      "Offene Stellen bei Startups, von der Jobseite jedes Startups und täglich geprüft. Stöbere nach Bereich, Stadt, Remote und Y Combinator und bewirb dich in der Originalanzeige.",
    facetDescription: {
      one: "{title}: {count} offene Stelle, von den Jobseiten der Startups und täglich geprüft. Sieh, welche Startups einstellen, und bewirb dich in der Originalanzeige.",
      other:
        "{title}: {count} offene Stellen, von den Jobseiten der Startups und täglich geprüft. Sieh, welche Startups einstellen, und bewirb dich in der Originalanzeige.",
    },
    companiesTitle: "Unternehmen, die jetzt einstellen, und wie sie einstellen",
    companiesDescription: {
      one: "{count} Unternehmen mit offenen Stellen auf der eigenen Karriereseite, Startups zuerst. Sieh, welches Bewerbersystem es nutzt, wo die Stellen sind und wie du dich bewirbst.",
      other:
        "{count} Unternehmen mit offenen Stellen auf der eigenen Karriereseite, Startups zuerst. Sieh, welches Bewerbersystem jedes nutzt, wo die Stellen sind und wie du dich bewirbst.",
    },
    companyTitle: {
      one: "{company} Karriere: {count} offene Stelle ({month})",
      other: "{company} Karriere: {count} offene Stellen ({month})",
    },
    companyTitleShort: {
      one: "{company} Karriere: {count} offene Stelle",
      other: "{company} Karriere: {count} offene Stellen",
    },
    companyTitleNone: "{company} Karriere und offene Stellen",
    companyDescription: {
      one: "{count} offene Stelle bei {company}, von der eigenen Karriereseite und täglich geprüft. Wo die Stellen sind, welches Bewerbersystem es nutzt und wie du dich bewirbst.",
      other:
        "{count} offene Stellen bei {company}, von der eigenen Karriereseite und täglich geprüft. Wo die Stellen sind, welches Bewerbersystem es nutzt und wie du dich bewirbst.",
    },
    companyDescriptionSystem: {
      one: "{count} offene Stelle bei {company}, täglich auf der eigenen Karriereseite geprüft. Bewirb dich über {system}: wo sie ist und wie dein Lebenslauf gelesen wird.",
      other:
        "{count} offene Stellen bei {company}, täglich auf der eigenen Karriereseite geprüft. Bewirb dich über {system}: wo sie sind und wie dein Lebenslauf gelesen wird.",
    },
    companyDescriptionMixed: {
      one: "{count} offene Stelle bei {company}, von der Karriereseite und öffentlichen Jobbörsen, täglich geprüft. Wo die Stellen sind, welches Bewerbersystem es nutzt und wie du dich bewirbst.",
      other:
        "{count} offene Stellen bei {company}, von der Karriereseite und öffentlichen Jobbörsen, täglich geprüft. Wo die Stellen sind, welches Bewerbersystem es nutzt und wie du dich bewirbst.",
    },
    companyDescriptionBoards: {
      one: "{count} offene Stelle bei {company}, von öffentlichen Jobbörsen und täglich geprüft. Wo die Stellen sind und wie du dich bewirbst.",
      other:
        "{count} offene Stellen bei {company}, von öffentlichen Jobbörsen und täglich geprüft. Wo die Stellen sind und wie du dich bewirbst.",
    },
    directoryTitle: "Unternehmen, die einstellen, von A bis Z: {letter}",
    directoryDescription: {
      one: "{count} Unternehmen mit dem Buchstaben {letter} hat offene Stellen auf der eigenen Karriereseite. Wo die Stellen sind, welches Bewerbersystem es nutzt und wie du dich bewirbst.",
      other:
        "{count} Unternehmen mit dem Buchstaben {letter} haben offene Stellen auf ihren eigenen Karriereseiten. Wo die Stellen sind, welches Bewerbersystem jedes nutzt und wie du dich bewirbst.",
    },
    systemCompaniesTitle: "Unternehmen, die mit {system} einstellen",
    systemCompaniesDescription: {
      one: "{count} Unternehmen nimmt Bewerbungen über {system} an, täglich auf der eigenen Jobseite geprüft. Seine offenen Stellen und wie {system} deinen Lebenslauf liest.",
      other:
        "{count} Unternehmen nehmen Bewerbungen über {system} an, täglich auf ihren eigenen Jobseiten geprüft. Ihre offenen Stellen und wie {system} deinen Lebenslauf liest.",
    },
  },
  titles: {
    family: "Startup-Jobs: {family}",
    city: "Startup-Jobs in {city}",
    remote: "Remote-Jobs bei Startups",
    yc: "Jobs bei Y-Combinator-Startups",
  },
  hub: {
    eyebrow: "Startup-Jobs",
    title: "Jobs bei Startups,",
    titleEm: "direkt von ihren eigenen Jobseiten",
    intro: {
      one: "{count} offene Stelle bei einem Startup, täglich von der eigenen Jobseite des Startups gelesen.",
      other:
        "{count} offene Stellen bei Startups, täglich von der Jobseite jedes Startups gelesen.",
    },
    introNone: "Offene Stellen bei Startups, täglich von der Jobseite jedes Startups gelesen.",
    introTail: "Jede Stelle führt zur Originalanzeige, wo du dich bewirbst.",
    newest: "Die neuesten Startup-Jobs",
    byRole: "Startup-Jobs nach Bereich",
    byCity: "Startup-Jobs nach Stadt",
    more: "Remote und Y Combinator",
    topCompanies: "Startups mit den meisten Stellen",
    allCompanies: "Alle Unternehmen, die einstellen",
  },
  facet: {
    intros: {
      family:
        "Offene Stellen im Bereich {family} bei Startups, täglich von der Jobseite jedes Startups gelesen.",
      city: "Offene Stellen bei Startups in {city}, täglich von der Jobseite jedes Startups gelesen.",
      remote: "Remote-Stellen bei Startups, täglich von der Jobseite jedes Startups gelesen.",
      yc: "Offene Stellen bei Startups aus Y Combinator, täglich von der Jobseite jedes Startups gelesen.",
    },
    newest: "Die neuesten Stellen",
    roles: "Nach Bereich",
    cities: "Wo diese Stellen sind",
    companies: "Startups mit den meisten Stellen",
    others: "Mehr Startup-Jobs",
    few: "Gerade passen nur wenige Stellen. Jeden Tag kommen neue dazu.",
    seeAll: "Alle Startup-Jobs ansehen",
  },
  familyWords: {
    engineering: "Technik und Entwicklung",
    data: "Daten und KI",
    design: "Design",
    product: "Produkt",
    marketing: "Marketing",
    sales: "Vertrieb",
    support: "Kundensupport",
    operations: "Betrieb",
    people: "Personal und Recruiting",
    finance: "Finanzen",
    legal: "Recht",
  },
  stats: {
    label: "Auf einen Blick",
    jobs: "Offene Stellen",
    companies: "Unternehmen, die einstellen",
    remote: "Remote",
    yc: "Bei YC-Startups",
    hybrid: "Hybrid",
    city: "Wichtigste Stadt",
    none: "Keine",
    share: "{percent} %",
  },
  card: {
    remote: "Remote",
    yc: "YC {batch}",
    posted: "Veröffentlicht am {date}",
    via: "über {source}",
    newTab: "(öffnet die Originalanzeige in einem neuen Tab)",
    count: {
      one: "{count} offene Stelle",
      other: "{count} offene Stellen",
    },
  },
  companies: {
    eyebrow: "Unternehmen, die einstellen",
    title: "Unternehmen, die jetzt einstellen,",
    titleEm: "und wie sie einstellen",
    intro: {
      one: "{count} Unternehmen hat offene Stellen auf der eigenen Karriereseite, täglich gelesen.",
      other:
        "{count} Unternehmen haben offene Stellen auf ihren eigenen Karriereseiten, täglich gelesen.",
    },
    introNone: "Unternehmen mit offenen Stellen auf ihren eigenen Karriereseiten, täglich gelesen.",
    introTail:
      "Jede Seite zeigt, welches Bewerbersystem das Unternehmen nutzt, wo die Stellen sind und wie du dich bewirbst.",
    startups: "Startups, die jetzt einstellen",
    most: "Die meisten offenen Stellen",
    systems: "Nach Bewerbersystem",
    systemCount: {
      one: "{count} Unternehmen",
      other: "{count} Unternehmen",
    },
    columns: {
      company: "Unternehmen",
      jobs: "Offene Stellen",
      city: "Wichtigste Stadt",
      system: "Bewerbersystem",
    },
  },
  company: {
    eyebrow: "Unternehmen",
    eyebrowStartup: "Startup",
    eyebrowYc: "Y Combinator {batch}",
    title: "Jobs bei {company}",
    intro: {
      one: "{count} offene Stelle bei {company}, täglich von der eigenen Karriereseite gelesen.",
      other: "{count} offene Stellen bei {company}, täglich von der eigenen Karriereseite gelesen.",
    },
    introMixed: {
      one: "{count} offene Stelle bei {company}, täglich von der Karriereseite und öffentlichen Jobbörsen gelesen.",
      other:
        "{count} offene Stellen bei {company}, täglich von der Karriereseite und öffentlichen Jobbörsen gelesen.",
    },
    introBoards: {
      one: "{count} offene Stelle bei {company}, täglich von öffentlichen Jobbörsen gelesen.",
      other: "{count} offene Stellen bei {company}, täglich von öffentlichen Jobbörsen gelesen.",
    },
    updated: "Aktualisiert am {date}",
    applyTitle: "So bewirbst du dich bei {company}",
    applySystem: "{company} nimmt Bewerbungen über {system} an, sein Bewerbersystem.",
    applyFeed:
      "Die Stellen von {company} hier kommen von {system}, einer Jobbörse für Remote-Arbeit.",
    applyRemote:
      "{remote} % der offenen Stellen sind remote und {hybrid} % hybrid; die übrigen sind vor Ort.",
    applyOnSite: "Die offenen Stellen sind vor Ort; keine nennt remote oder hybrid.",
    applyCity: "Die meisten sind in {city}.",
    applySteps:
      "Öffne unten eine Stelle, um die ganze Anzeige zu lesen und dich auf der Seite von {company} zu bewerben. Bevor du deinen Lebenslauf schickst, <link>vergleiche ihn mit der Anzeige</link>, damit die gefragten Fähigkeiten leicht zu finden sind.",
    systemGuide: "Wie {system} deinen Lebenslauf liest",
    careers: "Alle Stellen auf der Karriereseite von {company}",
    jobs: "Offene Stellen bei {company}",
    roles: "Nach Bereich",
    cities: "Wo die Stellen sind",
    moreJobs: {
      one: "Die neuesten {shown} von {count} offenen Stelle. Alle findest du auf der Karriereseite.",
      other:
        "Die neuesten {shown} von {count} offenen Stellen. Alle findest du auf der Karriereseite.",
    },
    none: "Gerade keine offenen Stellen. Jeden Tag kommen neue dazu.",
    // The company page's "tailor" actions (src/lean/client/a.ts tailorButtons); the note shows only while Free
    // includes tailored versions (src/config/plans.ts).
    tailorCta: "Lebenslauf für eine Stelle bei {company} anpassen",
    tailorFree: "Die erste Anpassung ist kostenlos.",
    tailorJob: "Lebenslauf anpassen",
  },
  directory: {
    crumb: "A bis Z",
    title: "Unternehmen mit dem Buchstaben {letter}",
    digits: "0–9",
    intro: {
      one: "{count} Unternehmen mit dem Buchstaben {letter} hat offene Stellen, täglich von der eigenen Karriereseite gelesen.",
      other:
        "{count} Unternehmen mit dem Buchstaben {letter} haben offene Stellen, täglich von ihren eigenen Karriereseiten gelesen.",
    },
    none: "Gerade hat kein Unternehmen mit dem Buchstaben {letter} offene Stellen. Jeden Tag kommen neue dazu.",
    letters: "Unternehmen nach Buchstabe",
    all: "Alle Unternehmen von A bis Z",
    companyLetter: "Alle Unternehmen mit dem Buchstaben {letter}",
    related: "Weitere Unternehmen, die einstellen",
    systemTitle: "Unternehmen, die mit {system} einstellen",
    systemIntro: {
      one: "{count} Unternehmen nimmt Bewerbungen über {system} an, täglich von der eigenen Jobseite gelesen.",
      other:
        "{count} Unternehmen nehmen Bewerbungen über {system} an, täglich von ihren eigenen Jobseiten gelesen.",
    },
    systemShown:
      "Die {shown} mit den meisten offenen Stellen. Alle Unternehmen stehen in der Liste von A bis Z.",
    systemNone:
      "Gerade hat kein Unternehmen, das mit {system} einstellt, offene Stellen. Jeden Tag kommen neue dazu.",
    jobs: {
      one: "{count} Stelle",
      other: "{count} Stellen",
    },
  },
  related: {
    title: "Weiter suchen",
    startupJobs: {
      title: "Startup-Jobs",
      text: "Die neuesten Stellen bei Startups, nach Bereich, Stadt, Remote und Y Combinator.",
    },
    companies: {
      title: "Unternehmen, die jetzt einstellen",
      text: "Jedes Unternehmen mit offenen Stellen, sein Bewerbersystem und wo seine Stellen sind.",
    },
    ats: {
      title: "ATS-Ratgeber",
      text: "Wie Greenhouse, Lever, Ashby, Workday und andere Bewerbersysteme deinen Lebenslauf lesen.",
    },
    jobMatch: {
      title: "Job-Match-Check",
      text: "Vergleiche deinen Lebenslauf mit einer Anzeige, bevor du dich bewirbst. Kostenlos, ohne Karte.",
    },
  },
  about: {
    title: "Woher diese Stellen kommen",
    text: "Otto liest jeden Tag die Jobseite jedes Unternehmens, auf Systemen wie Greenhouse, Lever und Ashby, und listet die Stellen, die er dort findet. Stellen, die vor mehr als 90 Tagen veröffentlicht wurden, und Initiativbewerbungen bleiben draußen, und eine Stelle in mehreren Städten erscheint nur einmal.",
  },
  unavailable:
    "Die Stellenliste ist gerade nicht verfügbar. Versuch es in ein paar Minuten noch einmal.",
} satisfies Translation<Messages["jobPages"]>;
