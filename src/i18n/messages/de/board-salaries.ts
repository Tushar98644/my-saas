import type { Messages } from "..";
import type { Translation } from "../../types";

// The Salaries page, in German.
export default {
  h1: "Was Jobs zahlen",
  lede: "Gehälter aus Stellen, die sie nennen, übernommen von den Karriereseiten der Unternehmen. Nur echte Spannen aus den Anzeigen, nie Schätzungen.",
  job: "Jobtitel",
  jobHint: "Jobtitel, zum Beispiel Pflegefachkraft oder Data Analyst",
  place: "Stadt oder Land",
  see: "Gehalt ansehen",
  failed: "Die Gehaltsdaten wurden nicht geladen. Versuch es in einer Minute erneut.",
  median: {
    all: "Mittleres Gehalt aller Jobs",
    title: "Mittleres Gehalt für {title}",
    place: "Mittleres Gehalt für Jobs in {place}",
    titlePlace: "Mittleres Gehalt für {title} in {place}",
  },
  perYear: "Pro Jahr, {currency}",
  half: {
    one: "Die Hälfte dieser Jobs zahlt zwischen <b>{low}</b> und <b>{high}</b>. Aus {count} Stelle mit Gehaltsangabe.",
    other:
      "Die Hälfte dieser Jobs zahlt zwischen <b>{low}</b> und <b>{high}</b>. Aus {count} Stellen mit Gehaltsangabe.",
  },
  chart: "Wie viele Jobs welchen Betrag zahlen",
  bar: {
    one: "{low} bis {high}: {count} Job",
    other: "{low} bis {high}: {count} Jobs",
  },
  byLevel: "Nach Stufe",
  byLevelNote: "Mittlere Hälfte und Median",
  byRole: "Gehalt nach Beruf",
  filterRoles: "Berufe filtern",
  role: "Beruf",
  posts: "Stellen mit Gehalt",
  medianYear: "Median pro Jahr",
  seeJobs: "Jobs ansehen",
  noRole: "Hier passt kein Beruf zu „{words}“.",
  byCountry: "Gehalt nach Land",
  byCountryNote: "In Landeswährung, mit {currency} daneben",
  country: "Land",
  localMedian: "Median vor Ort",
  inCurrency: "In {currency}",
  how: {
    title: "Wie wir zählen",
    text: "Jede Zahl hier stammt aus offenen Stellen, die ihr Gehalt nennen, übernommen von Karriereseiten und öffentlichen Jobbörsen. Wir nehmen die Mitte jeder Spanne und rechnen Stunden-, Tages- und Monatslöhne auf ein Jahr um. Zielgehälter und starke Ausreißer lassen wir weg, ebenso jeden Median aus weniger als {least} Stellen.",
    left: {
      one: "Diesmal haben wir {count} Stelle weggelassen.",
      other: "Diesmal haben wir {count} Stellen weggelassen.",
    },
    rates: "Beträge in {currency} sind mit festen Wechselkursen umgerechnet (Stand {month}).",
    ratesPlain: "Beträge in {currency} sind mit festen Wechselkursen umgerechnet.",
    end: "Die Spannen sind das, was Unternehmen anbieten, nicht das, was Menschen am Ende verdienen.",
  },
  posted: {
    failed: "Diese Jobs wurden nicht geladen. Versuch es in einer Minute erneut.",
    none: "{search}: gerade nichts offen. Versuch einen gängigeren Titel oder ein größeres Gebiet.",
    title: "{search}: was die Stellen angeben",
    noPay: "{search}: keine Gehaltsangabe",
    few: "Zu wenige Stellen nennen das Gehalt für eine typische Zahl, deshalb steht hier jede Spanne so, wie das Unternehmen sie angegeben hat.",
    silent: {
      one: "{count} offener Job, ohne Gehaltsangabe.",
      other: "{count} offene Jobs, alle ohne Gehaltsangabe.",
    },
    see: {
      one: "Den Job ansehen",
      other: "Alle {count} Jobs ansehen",
    },
  },
} satisfies Translation<Messages["boardSalaries"]>;
