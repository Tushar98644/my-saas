import type { Messages } from "..";
import type { Translation } from "../../types";

// One city's page, in German.
export default {
  h1: "Jobs in {city}",
  h1For: "{title} Jobs in {city}",
  allCities: "Alle Städte",
  lede: "Offene Jobs in und um {city}.",
  ledeMostly: "Offene Jobs in und um {city}, vor allem {kinds}.",
  companyWord: {
    one: "Unternehmen",
    other: "Unternehmen",
  },
  photo: "Foto: {by}, {licence}",
  near: "Städte in der Nähe",
  most: "Städte mit den meisten Jobs",
  nearFor: "Städte in der Nähe für „{words}“",
  mostFor: "Städte mit den meisten Jobs für „{words}“",
  at: "{jobs} bei {companies}",
  companies: {
    one: "{count} Unternehmen",
    other: "{count} Unternehmen",
  },
  inCountries: {
    one: "{jobs} in {count} Land",
    other: "{jobs} in {count} Ländern",
  },
  showEvery: "Alle Unternehmen in {city} zeigen",
  openCompany: "Seite des Unternehmens öffnen",
  hiringIn: "Unternehmen, die in {city} einstellen",
  who: "Wer hier einstellt",
  every: "Alle Unternehmen",
  count: {
    one: "<b>{count}</b> Job",
    other: "<b>{count}</b> Jobs",
  },
  countAt: {
    one: "<b>{count}</b> Job bei {company}",
    other: "<b>{count}</b> Jobs bei {company}",
  },
  findLabel: "Jobs in {city} suchen",
  noneWords: "Heute keine Jobs für „{words}“ hier",
  noneWordsNote: "Sieh dir alles an, was in {city} offen ist, oder dieselbe Suche überall.",
  none: "Heute keine offenen Jobs hier",
  noneNote: "Jeden Tag kommen neue Jobs dazu. Bis dahin gibt es in diesen Städten welche.",
  seeAll: "Alle Jobs in {city} ansehen",
  everywhere: "Überall suchen",
  filter: "Diese Jobs nach Gehalt, Stufe und mehr filtern",
} satisfies Translation<Messages["boardCity"]>;
