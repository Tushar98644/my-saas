import type { Messages } from "..";
import type { Translation } from "../../types";

// The board's nav and the Get Pro sheet, in French.
export default {
  close: "Fermer",
  nav: {
    main: "Navigation principale",
    jobs: "Emplois",
    myJobs: "Mes offres",
    resumes: "CV",
    companies: "Entreprises",
    salaries: "Salaires",
    map: "Carte",
    tools: "Outils",
    pricing: "Tarifs",
    signIn: "Connexion",
    addResume: "Ajouter mon CV",
    saved: "Enregistrées",
    savedJobs: "Offres enregistrées",
    getPro: "Passer à Pro",
    menu: "Menu",
    closeMenu: "Fermer le menu",
    account: "Compte, {email}",
    accountBilling: "Compte et facturation",
    deleted: "Supprimés récemment",
    feedback: "Envoyer un avis",
    signOut: "Déconnexion",
    pro: "Pro",
    free: "Forfait gratuit",
  },
  pro: {
    title: "Passer à Pro",
    already: "Tu as déjà Pro. Tu as accès à tout ici.",
    why: "Pro trouve toutes les offres qui correspondent à ton CV et t'aide à postuler.",
    get1: "Toutes les offres qui correspondent à ton CV, pas seulement {count} par jour",
    get2: "{resumes} CV adaptés et {letters} lettres de motivation par mois",
    get3: "Formulaires remplis dans Chrome à partir de ton CV ; tu vérifies et tu envoies",
    get4: "Le lien pour postuler à chaque offre",
    get5: "Les offres enregistrées, pour y revenir",
    howLong: "Tu en as besoin pour combien de temps ?",
    period: {
      "2week": "2 semaines",
      month: "1 mois",
      "3month": "3 mois",
    },
    renews: {
      "2week":
        "Se renouvelle toutes les 2 semaines jusqu'à ce que tu annules. Tu peux le faire quand tu veux depuis ton compte. Des taxes peuvent s'appliquer.",
      month:
        "Se renouvelle chaque mois jusqu'à ce que tu annules. Tu peux le faire quand tu veux depuis ton compte. Des taxes peuvent s'appliquer.",
      "3month":
        "Se renouvelle tous les 3 mois jusqu'à ce que tu annules. Tu peux le faire quand tu veux depuis ton compte. Des taxes peuvent s'appliquer.",
    },
    perWeek: "Environ {price} par semaine",
    closed: "Pro ne peut pas être acheté en ce moment. Réessaie plus tard.",
    signIn: "Me connecter pour passer à Pro",
    opening: "Ouverture du paiement…",
    per: {
      "2week": "pour 2 semaines",
      month: "par mois",
      "3month": "pour 3 mois",
    },
    adds: "Tout le forfait gratuit, plus :",
    suggested: "Conseillé",
    save: "Économise {amount}",
    get: "Passer à Pro pour {period}",
    comeBack: "Tu reviens sur cette page après la connexion.",
  },
} satisfies Translation<Messages["boardFrame"]>;
