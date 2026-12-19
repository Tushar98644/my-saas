import type { Messages } from "..";
import type { Translation } from "../../types";

// The Pricing page, in French.
export default {
  h1: "Gratuit pour chercher. Pro pour postuler.",
  lede: "Lire toutes les offres est gratuit, aussi longtemps que tu veux. Quand tu veux postuler, Pro ouvre les liens, adapte ton CV et remplit les formulaires.",
  free: "Gratuit",
  freeGets: {
    jobs: "Toutes les offres ouvertes, avec leur description complète",
    pages: "Toutes les entreprises, les salaires et la carte",
    fit: "Les {count} offres qui correspondent le mieux à ton CV",
    resume: {
      one: "{count} CV enregistré, adapté à {tailor} offres par mois",
      other: "{count} CV enregistrés, adaptés à {tailor} offres par mois",
    },
    track: "La liste de toutes les offres auxquelles tu as postulé",
    tools: "Tous les outils gratuits, sans compte",
  },
  browse: "Voir les offres",
  per: {
    "2week": "pour 2 semaines",
    month: "par mois",
    "3month": "pour 3 mois",
  },
  adds: "Tout le forfait gratuit, plus :",
  proGets: {
    fit: "Toutes les offres qui correspondent à ton CV, pas seulement {count}",
    links: "Le lien pour postuler à chaque offre, directement vers l'offre d'origine",
    resumes: "{count} CV par mois, chacun adapté à une offre",
    letters: "{count} lettres de motivation et réponses de formulaire par mois",
    forms: "Formulaires remplis dans Chrome ; tu vérifies et tu envoies",
    saved: "Les offres enregistrées, pour y revenir",
    formats: "Les {formats} formats, {resumes} CV et les téléchargements Word",
  },
  suggested: "Conseillé",
  save: "Économise {amount}",
  get: "Passer à Pro pour {period}",
  usd: "Les prix sont en dollars américains.",
  questions: "Questions",
  faq: {
    cancel: {
      q: "Comment annuler ?",
      a: "Depuis la page de ton compte, quand tu veux. Tu gardes ton forfait jusqu'à la fin de la période payée, et tu ne paies plus rien ensuite.",
    },
    tax: {
      q: "Vais-je payer des taxes en plus ?",
      a: "Selon l'endroit où tu vis, une taxe de vente ou la TVA peut s'ajouter au paiement. Les prix sont en dollars américains, et ta banque peut les convertir dans ta devise.",
    },
    payments: {
      q: "Qui gère les paiements ?",
      a: "{merchant}, notre marchand officiel (merchant of record). Il traite ton paiement sur sa propre page de paiement, t'envoie tes reçus et gère la taxe sur les ventes ou la TVA, et ton relevé bancaire affiche le prélèvement à son nom, commençant par {prefix}. Nous ne voyons jamais ton numéro de carte complet.",
    },
    refund: {
      q: "Puis-je obtenir un remboursement ?",
      a: "Les demandes de remboursement sont traitées par {merchant}, notre marchand officiel, selon ses <link>conditions acheteur</link>. Tu peux aussi annuler à tout moment depuis la page de ton compte, et on ne te prélèvera plus rien. Consulte notre <link>politique de remboursement</link>.",
    },
    change: {
      q: "Puis-je changer la fréquence de paiement ?",
      a: "Pas en cours de période. Annule depuis la page de ton compte : tu gardes Pro jusqu'à la fin de la période payée, puis tu choisis 2 semaines, 1 mois ou 3 mois.",
    },
    resumes: {
      q: "Que deviennent mes CV si j'annule ?",
      a: "Rien. Ils restent à toi, et tu peux continuer à les modifier et à les télécharger gratuitement.",
    },
  },
} satisfies Translation<Messages["boardPricing"]>;
