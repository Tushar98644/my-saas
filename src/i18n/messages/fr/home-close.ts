import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Ajouter mon CV",
    continueWith: "Continuer avec {title}",
  },
  footer: {
    tagline: "Toute ta recherche d'emploi, au même endroit. Otto rédige. Tu décides.",
    groups: {
      explore: "Explorer",
      company: "Entreprise",
    },
    links: {
      chrome: "Otto pour Chrome",
      resumeChecker: "Vérificateur de CV",
      connector: "Connecteur Otto Jobs",
      about: "À propos",
      contact: "Nous contacter",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
