import type { Messages } from "..";
import type { Translation } from "../../types";

// The comparison pages around each product's facts, in German.
export default {
  title: "{brand} vs {name}",
  meta: {
    index: {
      title: "{brand} im Vergleich mit {count} Lebenslauf- und Job-Tools",
      description:
        "Faire, belegte Vergleiche von {brand} mit {count} Lebenslauf- und Job-Tools wie Jobscan, Teal, Simplify und Huntr: Stärken und was die Tarife bieten.",
    },
    page: {
      title: "{name}-Alternative: {compare} verglichen",
      description:
        "{compare}: was jedes gut kann, was Gratis- und Bezahltarife enthalten und wo sie sich unterscheiden. Laut den Seiten der Produkte selbst.",
    },
  },
  crumb: "Vergleiche",
  index: {
    eyebrow: "Vergleich",
    title: "{brand} im Vergleich",
    intro:
      "{short} hört nicht beim Lebenslauf auf: Er begleitet dich weiter zu den Jobs und den Stellenanzeigen. So schneidet er im Vergleich ab, Tool für Tool.",
    facts:
      "Die Angaben zu jedem Produkt stammen von seiner eigenen Website, Stand <link>{month}</link>, und jede Seite verlinkt alle ihre Quellen.",
    listTitle: "{brand} vs die anderen",
    cta: "Teste {brand} mit deinem Lebenslauf",
  },
  pipeline: {
    title: "Mehr als ein Lebenslauf-Check",
    intro:
      "{brand} ist deine ganze Jobsuche in einem Konto: ein Lebenslauf, den Bewerbermanagementsysteme lesen, jeden Tag passende Jobs und eine Chrome-Erweiterung, die dein Match bei jeder Stellenanzeige zeigt.",
    steps: {
      check: {
        title: "Prüfe deinen Lebenslauf",
        text: "Sieh, was Bewerbermanagementsysteme lesen, verbessere schwache Zeilen mit Otto und lade ein sauberes PDF herunter.",
      },
      jobs: {
        title: "Finde passende Jobs",
        text: "Offene Stellen von den eigenen Websites der Unternehmen, täglich gelesen und nach deinem Lebenslauf sortiert.",
      },
      extension: {
        title: "Match bei jeder Stellenanzeige",
        text: "Die Chrome-Erweiterung zeigt dein Match bei einer Stellenanzeige, während du sie liest, und füllt die Bewerbung aus.",
      },
    },
  },
  page: {
    eyebrow: "{name}-Alternative",
    intro:
      "{brand} ist deine ganze Jobsuche in einem Konto: ein Lebenslauf, den Bewerbermanagementsysteme lesen, jeden Tag passende Jobs und eine Chrome-Erweiterung, die dein Match bei jeder Stellenanzeige zeigt.",
    tryTitle: "Teste es mit deinem Lebenslauf",
    matchCheck: "Kostenlosen Job-Abgleich starten",
    noSignIn: "Kostenlos, ohne Anmeldung.",
    // First screen, for a product with a plain monthly price (src/lib/seo-pages/compare.ts monthly).
    priceLine:
      "Der Job-Abgleich von {short} ist kostenlos, ohne Konto. {plan} kostet {price} im Monat (Stand: {date}).",
    reasonsTitle: "Gründe für {brand}",
    sideBySide: "{short} und {name} nebeneinander",
    tableCaption: "{brand} und {name} nebeneinander",
    fromSite:
      "Alles über {name} auf dieser Seite stammt von seiner eigenen Website, <link>{checked}</link>.",
    byCountry:
      "{name} zeigt jedem Land eigene Preise; alle Preise hier sind die, die es in Indien angezeigt hat.",
    pricesChange: "Preise und Tarife ändern sich, prüfe also die <link>Quellen</link>.",
    checkedOn: "geprüft am {date}",
    asListed: "wie im {month} angegeben",
    pickTitle: "Sieh, was {short} aus deinem Lebenslauf macht",
    pickText: "Ihn zu prüfen und mit einem Job abzugleichen ist kostenlos, ohne Karte.",
    sources: "Quellen",
    pricing: "Preise von {brand}",
    pricesNote: "Preise in US-Dollar. Es können Steuern anfallen.",
    trademark:
      "{name} ist eine Marke ihres Inhabers und wird hier nur genannt, um das Produkt zu benennen. Diese Seite ist nicht mit {name} entstanden und wird auch nicht von ihm unterstützt. Ist etwas veraltet? Schreib an <link>{email}</link>, und wir prüfen es.",
    moreTitle: "Weitere Vergleiche",
  },
} satisfies Translation<Messages["compare"]>;
