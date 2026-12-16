import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Ajouter mon CV",
    continueWith: "Continuer avec {title}",
  },
  pricing: {
    eyebrow: "Tarifs",
    title: "Commence gratuitement.",
    dim: "Paie quand la recherche s'intensifie.",
    lead: "<b>{free} couvre la vérification du CV et tes {matches} offres les plus proches.</b> {pro} ajoute toutes les offres compatibles, Remplir avec Otto et Rédiger avec Otto dans Chrome, et plus d'adaptations.",
    trialLead: "Essaie {pro} {days} jours pour {price}.",
    compare: "Comparer tous les forfaits",
    audience: {
      free: "Pour un premier aperçu.",
      pro: "Pour une recherche active.",
      max: "Pour une recherche intense.",
    },
    noCard: "Sans carte bancaire",
    perMonth: "/ mois",
    perMonthSpoken: "par mois",
    perYear: "/ an",
    perYearSpoken: "par an",
    yearly: "ou {price} par an",
    trialTag: "{price} pour {days} jours",
    tryFor: "Essayer {plan} pour {price}",
    choose: "Choisir {plan}",
    eachMonth: "Chaque mois",
    features: {
      check: "<b>Vérification du CV</b>, tel que le lit le logiciel de recrutement",
      fixes: {
        one: "<b>{count}</b> correction de ligne",
        other: "<b>{count}</b> corrections de ligne",
      },
      matches: "Tes <b>{count} offres</b> les plus proches",
      freeFiles: "{resumes}, {templates}, en PDF",
      tailored: { one: "<b>{count}</b> CV adapté", other: "<b>{count}</b> CV adaptés" },
      fill: "<b>Remplir avec Otto</b> et <b>Rédiger avec Otto</b> sur les formulaires de candidature",
      everyMatch: "<b>Toutes</b> les offres compatibles, avec filtres",
      proFiles: "{resumes} et fichiers Word",
      everything: "Tout {plan}, et plus encore :",
      resumes: { one: "{count} CV", other: "{count} CV" },
      templates: { one: "{count} modèle", other: "{count} modèles" },
      tracked: { one: "{count} offre suivie", other: "{count} offres suivies" },
    },
    notes: {
      dollars: "Prix en dollars américains",
      trial: {
        one: "L'essai à {price} inclut {count} CV adapté",
        other: "L'essai à {price} inclut {count} CV adaptés",
      },
      cancel: "Résiliable à tout moment",
    },
  },
  closing: {
    otterAlt: "Otto la loutre",
    title: "Laisse Otto trouver ton prochain emploi.",
    lead: "Ajoute ton CV une seule fois, puis installe l'extension. <b>Sans carte bancaire.</b>",
    add: "Ajouter mon CV",
    extension: "Installer l'extension Chrome",
  },
  footer: {
    tagline: "Toute ta recherche d'emploi, au même endroit. Otto rédige. Tu décides.",
    groups: {
      explore: "Explorer",
      company: "Entreprise",
    },
    links: {
      resumeCheck: "Vérification du CV",
      jobs: "Offres et carte",
      chrome: "Otto pour Chrome",
      resumeChecker: "Vérificateur de CV",
      connector: "Connecteur Otto Jobs",
      contact: "Nous contacter",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
