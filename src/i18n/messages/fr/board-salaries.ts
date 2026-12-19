import type { Messages } from "..";
import type { Translation } from "../../types";

// The Salaries page, in French.
export default {
  h1: "Ce que paient les offres",
  lede: "Les salaires des offres qui les affichent, tirés des pages carrières des entreprises. Uniquement de vraies fourchettes publiées, jamais d'estimations.",
  job: "Intitulé du poste",
  jobHint: "Intitulé, comme infirmier ou data analyst",
  place: "Ville ou pays",
  see: "Voir le salaire",
  failed: "Les salaires n'ont pas pu être chargés. Réessaie dans une minute.",
  median: {
    all: "Salaire médian des offres",
    title: "Salaire médian des offres {title}",
    place: "Salaire médian des offres : {place}",
    titlePlace: "Salaire médian des offres {title} : {place}",
  },
  perYear: "Par an, {currency}",
  half: {
    one: "La moitié de ces offres paie entre <b>{low}</b> et <b>{high}</b>. D'après {count} offre qui affiche le salaire.",
    other:
      "La moitié de ces offres paie entre <b>{low}</b> et <b>{high}</b>. D'après {count} offres qui affichent le salaire.",
  },
  chart: "Combien d'offres paient chaque montant",
  bar: {
    one: "{low} à {high} : {count} offre",
    other: "{low} à {high} : {count} offres",
  },
  byLevel: "Par niveau",
  byLevelNote: "Moitié centrale et médiane",
  byRole: "Salaire par poste",
  filterRoles: "Filtrer les postes",
  role: "Poste",
  posts: "Offres avec salaire",
  medianYear: "Médiane par an",
  seeJobs: "Voir les offres",
  noRole: "Aucun poste ici ne correspond à « {words} ».",
  byCountry: "Salaire par pays",
  byCountryNote: "En monnaie locale, avec {currency} à côté",
  country: "Pays",
  localMedian: "Médiane locale",
  inCurrency: "En {currency}",
  how: {
    title: "Comment nous comptons",
    text: "Chaque chiffre ici vient d'offres ouvertes qui indiquent leur salaire, tirées des pages carrières des entreprises et de sites d'emploi publics. Nous prenons le milieu de chaque fourchette publiée et ramenons à l'année les salaires horaires, journaliers et mensuels. Les rémunérations à objectifs atteints et les valeurs extrêmes sont exclues, tout comme les médianes fondées sur moins de {least} offres.",
    left: {
      one: "Cette fois, {count} offre a été exclue.",
      other: "Cette fois, {count} offres ont été exclues.",
    },
    rates: "Les montants en {currency} sont convertis à des taux de change fixes ({month}).",
    ratesPlain: "Les montants en {currency} sont convertis à des taux de change fixes.",
    end: "Les fourchettes publiées sont ce que les entreprises proposent, pas ce que les gens gagnent au final.",
  },
  posted: {
    failed: "Ces offres n'ont pas pu être chargées. Réessaie dans une minute.",
    none: "« {search} » : rien d'ouvert en ce moment. Essaie un intitulé plus courant ou une zone plus large.",
    title: "« {search} » : ce que les offres annoncent",
    noPay: "« {search} » : aucun salaire affiché",
    few: "Trop peu d'offres affichent le salaire pour donner un chiffre type. Voici donc chaque fourchette, telle que l'entreprise l'a publiée.",
    silent: {
      one: "{count} offre ouverte, et elle n'indique pas le salaire.",
      other: "{count} offres ouvertes, et aucune n'indique le salaire.",
    },
    see: {
      one: "Voir l'offre",
      other: "Voir les {count} offres",
    },
  },
} satisfies Translation<Messages["boardSalaries"]>;
