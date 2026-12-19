import type { Messages } from "..";
import type { Translation } from "../../types";

// The Companies page and its filters, in French.
export default {
  h1: "Les entreprises qui recrutent en ce moment",
  lede: "Chaque entreprise ici a des offres ouvertes aujourd'hui, tirées de sa page carrières. Ouvres-en une pour voir toutes ses offres, où elle recrute et à quel rythme.",
  find: "Trouver une entreprise par son nom",
  label: "Entreprises",
  sort: {
    jobs: "Le plus d'offres",
    new: "Le plus de nouveautés cette semaine",
    pay: "Meilleur salaire habituel",
    name: "De A à Z",
  },
  startup: "Startup",
  countries: {
    one: "{count} pays",
    other: "{count} pays",
  },
  none: "Aucune",
  unitNew: "cette semaine",
  unitRemote: "en télétravail",
  head: {
    company: "Entreprise",
    mostly: "Recrute surtout pour",
    matching: "Offres trouvées",
    open: "Offres ouvertes",
    pay: "Salaire habituel",
  },
  count: {
    one: "<b>{count}</b> entreprise",
    other: "<b>{count}</b> entreprises",
  },
  failed: "Les entreprises n'ont pas pu être chargées. Recharge la page pour réessayer.",
  noName: "Aucune entreprise de ce nom aujourd'hui.",
  noFilters: "Aucune entreprise ne correspond à tous ces filtres aujourd'hui.",
  every: "Voir toutes les entreprises",
  showing: "{shown} sur {total} affichées",
  more: "Voir plus d'entreprises",
  show: {
    one: "Voir {count} entreprise",
    other: "Voir {count} entreprises",
  },
  showAny: "Voir les entreprises",
  hiringFor: "Recrute pour",
  week: "Nouvelles offres cette semaine",
  visa: "Parrainage de visa",
  size: {
    "1-10": "1 à 10",
    "11-50": "11 à 50",
    "51-200": "51 à 200",
    "201": "Plus de 200",
  },
  sizeJobs: "{size} offres ouvertes",
} satisfies Translation<Messages["boardCompanies"]>;
