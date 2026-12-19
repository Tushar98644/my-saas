import type { Messages } from "..";
import type { Translation } from "../../types";

// One city's page, in French.
export default {
  h1: "Offres d'emploi à {city}",
  h1For: "Offres {title} à {city}",
  allCities: "Toutes les villes",
  lede: "Offres ouvertes à {city} et aux alentours.",
  ledeMostly: "Offres ouvertes à {city} et aux alentours, surtout en {kinds}.",
  companyWord: {
    one: "Entreprise",
    other: "Entreprises",
  },
  photo: "Photo : {by}, {licence}",
  near: "Villes proches",
  most: "Villes avec le plus d'offres",
  nearFor: "Villes proches pour « {words} »",
  mostFor: "Villes avec le plus d'offres pour « {words} »",
  at: "{jobs} dans {companies}",
  companies: {
    one: "{count} entreprise",
    other: "{count} entreprises",
  },
  inCountries: {
    one: "{jobs} dans {count} pays",
    other: "{jobs} dans {count} pays",
  },
  showEvery: "Voir toutes les entreprises à {city}",
  openCompany: "Ouvrir la page de l'entreprise",
  hiringIn: "Entreprises qui recrutent à {city}",
  who: "Qui recrute ici",
  every: "Toutes les entreprises",
  count: {
    one: "<b>{count}</b> offre",
    other: "<b>{count}</b> offres",
  },
  countAt: {
    one: "<b>{count}</b> offre chez {company}",
    other: "<b>{count}</b> offres chez {company}",
  },
  findLabel: "Chercher des offres à {city}",
  noneWords: "Aucune offre pour « {words} » ici aujourd'hui",
  noneWordsNote: "Regarde toutes les offres ouvertes à {city}, ou lance la même recherche partout.",
  none: "Aucune offre ouverte ici aujourd'hui",
  noneNote: "De nouvelles offres arrivent chaque jour. En attendant, ces villes en ont.",
  seeAll: "Voir toutes les offres à {city}",
  everywhere: "Chercher partout",
  filter: "Filtrer ces offres par salaire, niveau et autres critères",
} satisfies Translation<Messages["boardCity"]>;
