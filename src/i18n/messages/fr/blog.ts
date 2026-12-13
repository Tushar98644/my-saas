import type { Messages } from "..";
import type { Translation } from "../../types";

// The blog's words around the articles, in French. They publish nothing until articles are translated
// (docs/blog-translation.md).
export default {
  crumb: "Blog",
  meta: {
    title: "Guides de recherche d'emploi : CV, entretiens et modèles",
    description:
      "Des guides pratiques sur le CV, les candidatures et les entretiens, par l'équipe {brand}. Chacun commence par un modèle, une checklist ou un outil.",
  },
  index: {
    eyebrow: "Blog",
    title: "Guides de recherche d'emploi",
    titleEm: "avec de quoi agir dès aujourd'hui.",
    intro:
      "Des guides clairs et pratiques sur le CV, les candidatures et les entretiens. Chacun commence par un modèle, une checklist ou un outil à utiliser tout de suite.",
    latest: "Le plus récent",
    read: "Lire le guide",
    allTitle: "Tous les articles",
    moreTitle: "Plus de guides",
    feed: "Flux RSS",
  },
  article: {
    byline: "Par l'équipe {brand}",
    updated: "Mis à jour le {date}",
    readTime: "{minutes} min de lecture",
    contents: "Sur cette page",
    top: "Modèle",
    checklist: "Checklist",
    copy: "Copier le modèle",
    copied: "Copié",
    copyWhat: "modèle",
    copyFailed: "Copie impossible",
    copyFailedHint: "Sélectionne le texte dans le cadre et copie-le depuis là.",
    example: "Exemple",
    why: "Pourquoi ça marche",
    toolsTitle: "Essaie avec Otto",
    faqTitle: "Questions fréquentes",
    relatedTitle: "À lire aussi",
  },
  tools: {
    resumeChecker: {
      title: "Vérificateur de CV",
      text: "Importe ton CV en PDF ou Word pour voir le texte qu'en tire le logiciel de recrutement et quelles vérifications du fichier il passe. Sans compte.",
    },
    jobMatch: {
      title: "Compatibilité avec l'offre",
      text: "Colle ton CV et une offre d'emploi pour voir quelles compétences l'offre cite et lesquelles ton CV montre.",
    },
    bulletChecker: {
      title: "Vérificateur de lignes de CV",
      text: "Colle les lignes de ton CV pour voir lesquelles commencent faiblement, oublient un résultat ou s'appuient sur des formules toutes faites.",
    },
    aiResumeCheck: {
      title: "Ton CV sonne-t-il IA ?",
      text: "Colle ton CV pour voir quelles lignes sonnent comme un texte d'IA générique et comment les rendre plus personnelles.",
    },
    scamCheck: {
      title: "Détecteur d'offres frauduleuses",
      text: "Colle une offre ou un message pour voir les signes d'un faux emploi avant de répondre.",
    },
  },
  freeTools: {
    title: "Sur le blog",
    text: "Des guides pratiques de l'équipe {brand}, chacun avec un modèle ou une checklist à copier.",
    all: "Tous les articles",
  },
} satisfies Translation<Messages["blog"]>;
