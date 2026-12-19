import type { Messages } from "..";
import type { Translation } from "../../types";

// One company's page, and the facts about a company shown beside its jobs, in French.
export default {
  allCompanies: "Toutes les entreprises",
  breadcrumb: "Fil d'Ariane",
  thisCompany: "cette entreprise",
  showOnly: "Voir seulement {name}",
  openJobs: {
    one: "Offre ouverte",
    other: "Offres ouvertes",
  },
  newMonth: "Nouvelles en 30 jours",
  usualPay: "Salaire habituel",
  speed: {
    title: "À quel rythme elle recrute",
    none: "Aucune nouvelle offre ces 30 derniers jours.",
    one: "1 nouvelle offre, publiée cette semaine.",
    month: {
      one: "<b>{count}</b> nouvelle offre ces 30 derniers jours.",
      other: "<b>{count}</b> nouvelles offres ces 30 derniers jours.",
    },
    week: {
      one: "<b>{count}</b> nouvelle offre ces 30 derniers jours, dont <b>{week}</b> cette semaine.",
      other:
        "<b>{count}</b> nouvelles offres ces 30 derniers jours, dont <b>{week}</b> cette semaine.",
    },
    start: "Il y a 30 jours",
    today: "Aujourd'hui",
  },
  workplaces: "Télétravail ou sur site",
  pay: {
    title: "Combien elle paie",
    few: "Trop peu de ces offres affichent le salaire pour donner un chiffre fiable.",
    middle: "par an, la médiane de ses offres",
    half: "La moitié paie entre <b>{low}</b> et <b>{high}</b>.",
    from: {
      one: "D'après {count} offre qui affiche un salaire en {currency}.",
      other: "D'après les {count} offres qui affichent un salaire en {currency}.",
    },
    fromAll: {
      one: "D'après {count} offre, en {currency}.",
      other: "D'après ses {count} offres, en {currency}.",
    },
  },
  website: "Site web",
  founders: {
    title: "Fondateurs",
    know: {
      one: "Nous connaissons {count} personne qui a fondé {company}. Il peut y en avoir d'autres.",
      other:
        "Nous connaissons {count} personnes qui ont fondé {company}. Il peut y en avoir d'autres.",
    },
    see: {
      one: "Voir qui l'a fondée",
      other: "Voir qui l'a fondée",
    },
    pro: "Les informations sur les fondateurs font partie de Pro.",
    loading: "Chargement…",
    on: "{name} sur {site}",
    profile: "Profil",
  },
  hires: {
    city: "Recrute à {place}.",
    country: "Pays où elle recrute : {place}.",
    countries: {
      one: "Recrute dans {count} pays : {place}.",
      other: "Recrute dans {count} pays, surtout : {place}.",
    },
    two: "Recrute à {first} et à {second}.",
    more: "Recrute à {first}, à {second} et dans d'autres villes.",
    remote: "Toutes les offres sont en télétravail.",
    onsite: "Toutes les offres sont sur site.",
  },
  similar: "Entreprises aux offres similaires",
  hireFor: "Pour quels métiers elle recrute",
  hireWhere: "Où elle recrute",
  levels: "Niveaux",
  gone: {
    title: "Aucune offre ouverte ici en ce moment",
    text: "Cette entreprise n'a pas d'offre ouverte sur Otto aujourd'hui, ou son adresse a changé. D'autres recrutent pour les mêmes métiers.",
    companies: "Voir qui recrute",
  },
  browse: "Voir toutes les offres",
  ofAll: {
    one: "<b>{shown}</b> sur {count} offre",
    other: "<b>{shown}</b> sur {count} offres",
  },
  findLabel: "Chercher dans les offres de {company}",
  find: "Chercher dans ces offres",
  failed: "Les offres n'ont pas pu être chargées. Recharge la page pour réessayer.",
  none: {
    words: "Aucune offre chez {company} ne correspond à « {words} ».",
    both: "Aucune offre chez {company} ne correspond à « {words} » avec ces filtres.",
    filters: "Aucune offre chez {company} ne correspond à ces filtres.",
    all: {
      one: "Voir l'offre ({count})",
      other: "Voir les {count} offres",
    },
  },
} satisfies Translation<Messages["boardCompany"]>;
