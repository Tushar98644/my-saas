import type { Messages } from "..";
import type { Translation } from "../../types";

// Header, footer, navigation, the language hint and the 404 page, in French.
export default {
  nav: {
    label: "Navigation principale",
    jobs: "Emplois",
    companies: "Entreprises",
    salaries: "Salaires",
    map: "Carte",
    tools: "Outils",
    pricing: "Tarifs",
    signIn: "Connexion",
    dashboard: "Tableau de bord",
    menu: "Menu",
  },
  checkMyResume: "Ajouter mon CV",
  // At the end of every tool's page: three more tools, then the way back to all of them.
  moreTools: { title: "Autres outils", all: "Voir tous les outils" },
  footer: {
    label: "Pied de page",
    groups: {
      product: "Produit",
      legal: "Juridique",
    },
    links: {
      resumeBuilder: "Créateur de CV",
      jobMatch: "Test de compatibilité",
      freeTools: "Outils gratuits",
      applicationTracker: "Suivi des candidatures",
      pricing: "Tarifs",
      resumeExamples: "Exemples de CV",
      resumeTemplates: "Modèles de CV",
      atsGuides: "Guides ATS",
      comparisons: "Comparatifs",
      blog: "Blog",
      jobLists: "Offres par métier et lieu",
      startupJobs: "Offres en startup",
      hiringReport: "Rapport sur le recrutement en startup",
      students: "Pour les étudiants",
      privacy: "Confidentialité",
      terms: "Conditions",
      refunds: "Remboursements",
      acceptableUse: "Utilisation acceptable",
    },
    payments: "Paiements par {merchant}",
    language: "Langue",
  },
  languageHint: {
    text: "Cette page existe aussi en français.",
    link: "Lire en français",
    dismiss: "Fermer",
  },
  notFound: {
    title: "Page introuvable",
    otto: "Otto la loutre, l'air inquiet",
    text: "J'ai cherché partout, mais cette page n'est pas ici. Le lien est peut-être ancien ou mal saisi.",
    home: "Aller à la page d'accueil",
  },
} satisfies Translation<Messages["site"]>;
