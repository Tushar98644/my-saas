import type { Messages } from "..";
import type { Translation } from "../../types";

// The pricing page, plan cards and shared price words, in French; plan names stay as they are.
export default {
  prices: {
    cancelAnytime: "Annule quand tu veux.",
    perInterval: {
      "2week": "toutes les 2 semaines",
      month: "par mois",
      "3month": "tous les 3 mois",
    },
    priceLabel: {
      "2week": "{price}/2 semaines",
      month: "{price}/mois",
      "3month": "{price}/3 mois",
    },
    trialOffer: "{plan} pendant {days} jours",
    trialHeadline: "Essaie {offer}",
    trialSentence:
      "{price} pendant {days} jours, puis {planPrice} {perInterval}. Annule quand tu veux avant la fin de l'essai.",
    monthly: "{price} par mois. Annule quand tu veux.",
    twoWeeks: "{price} toutes les 2 semaines. Annule quand tu veux.",
    threeMonths:
      "{price} tous les 3 mois, soit environ {perMonth} par mois. {saved} de moins qu'en payant au mois.",
    threeMonthsFlat: "{price} tous les 3 mois. Annule quand tu veux.",
    perPeriod: { month: "par mois", trial: "pendant l'essai" },
  },
  features: {
    fix: "corrections de ligne",
    tailor: "versions adaptées",
    letter: "lettres de motivation et réponses",
    import: "lectures par IA d'un CV importé",
    draft: "brouillons « Créer avec Otto »",
  },
  credit: {
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "versions adaptées",
      letter: "lettres",
      fix: "corrections de ligne",
      import: "lectures de CV par IA",
      draft: "brouillons « Créer avec Otto »",
    },
    each: {
      tailor: "{price} par version adaptée",
      letter: "{price} par lettre",
      fix: "{price} par correction de ligne",
      import: "{price} par lecture de CV par IA",
      draft: "{price} par brouillon « Créer avec Otto »",
    },
    cents: "{cents} ¢",
  },
  plans: {
    period: {
      month: { short: "/mois", spoken: "par mois" },
    },
    free: "gratuit",
  },
  copy: {
    free: {
      summary: "Tes offres les plus compatibles, et un CV à vérifier et corriger.",
      note: "Sans carte bancaire",
      outcomes: {
        upload: "Importe un CV et vois ce que lit le logiciel de recrutement",
        download: "Télécharge un PDF propre au format {formats}",
        matches: "Tes {count} offres les plus compatibles, trouvées chaque jour",
        extension: "Ta compatibilité sur n'importe quelle offre, avec Otto pour Chrome",
        tailor: {
          one: "Otto corrige tes lignes et adapte ton CV à {count} offre par mois",
          other: "Otto corrige tes lignes et adapte ton CV à {count} offres par mois",
        },
        track: "Suis toutes tes candidatures, avec des rappels de relance",
      },
    },
    pro: {
      summary: "Toutes les offres compatibles, et des formulaires remplis pour toi.",
      lead: "Tout ce qu'offre Free, plus :",
      note: "Annule quand tu veux depuis ton compte",
      ai: {
        tailor: "Otto adapte ton CV à chaque offre et écrit tes lettres de motivation",
      },
      tools: {
        apply:
          "Remplir avec Otto remplit les formulaires de candidature, et Rédiger avec Otto écrit les réponses",
        links: "Le lien pour postuler de chaque offre",
        formats: "Les {formats} formats, jusqu'à {resumes} CV et les téléchargements Word",
        jobs: "Toutes tes offres compatibles parmi {open} offres ouvertes, avec filtres et offres enregistrées",
        jobsNoCount: "Des offres ouvertes associées à ton CV, avec filtres et offres enregistrées",
      },
    },
    resumes: { one: "{count} CV", other: "{count} CV" },
    trackedApplications: {
      one: "{count} candidature suivie",
      other: "{count} candidatures suivies",
    },
    limit: "{count} {label} {period}",
    quota: {
      free: "{resumes} · {fix} {fixLabel} · {tailor} {tailorLabel} d'Otto {period}",
      paid: "{items} {period}",
      item: "{count} {label}",
      letters: "lettres et messages",
    },
  },
  faq: {
    trial: {
      question: "Comment fonctionne l'essai Pro ?",
      answer:
        "Les nouveaux comptes peuvent essayer Pro pendant {days} jours, une fois par personne. Tu ajoutes une carte au paiement et tu paies {price} (plus les éventuelles taxes) au début de l'essai. À la fin de l'essai, Pro démarre à {priceLabel}. Annule quand tu veux avant la fin de l'essai et tu ne paies rien de plus.",
    },
    free: {
      question: "Qu'est-ce qui reste gratuit ?",
      answer:
        "Tes {matches} offres les plus compatibles, ta compatibilité sur les offres avec Otto pour Chrome, l'import avec le lecteur de base, la vue recruteur, la modification et la correction à la main, {fix} corrections de ligne et {tailor} versions adaptées par mois avec Otto, {resumes}, les formats Classic et Compact, les téléchargements PDF et jusqu'à {applications} avec des rappels de relance. Sans carte bancaire, sans limite de durée. La liste complète des offres compatibles avec filtres, Remplir avec Otto et Rédiger avec Otto, plus de corrections de ligne et de versions adaptées, le reste de l'aide IA d'Otto, les autres formats, jusqu'à {proResumes} CV, les téléchargements Word et la vérification de l'autorisation de travail sont inclus avec Pro. Si un forfait payant prend fin, tout ce que tu as créé reste : tu peux toujours l'ouvrir, le modifier et le télécharger.",
    },
    payments: {
      question: "Qui gère les paiements ?",
      answer:
        "{merchant}, notre marchand officiel (merchant of record). Il traite ton paiement sur sa propre page de paiement, t'envoie tes reçus et gère la taxe sur les ventes ou la TVA, et ton relevé bancaire affiche le prélèvement à son nom, commençant par {prefix}. Nous ne voyons jamais ton numéro de carte complet.",
    },
    tax: {
      question: "Vais-je payer des taxes en plus ?",
      answer:
        "Selon l'endroit où tu vis, une taxe sur les ventes ou la TVA peut être ajoutée au paiement. Les prix sont en dollars américains, et ta banque peut les convertir dans ta devise.",
    },
    cancel: {
      question: "Comment annuler ?",
      answer:
        "Depuis la page de ton compte, à tout moment. Tu gardes ton forfait jusqu'à la fin de la période payée, et on ne te prélèvera plus rien.",
    },
    refund: {
      question: "Puis-je obtenir un remboursement ?",
      answer:
        "Les demandes de remboursement sont traitées par {merchant}, notre marchand officiel, selon ses <link>conditions acheteur</link>. Tu peux aussi annuler à tout moment depuis la page de ton compte, et on ne te prélèvera plus rien. Consulte notre <link>politique de remboursement</link>.",
    },
    limits: {
      question: "Quelles sont les limites ?",
      free: "Free inclut {fix} {fixLabel} (l'aide sur le résumé de profil compte pour une) et {tailor} {tailorLabel} par mois, réinitialisées au début de chaque mois, et aucune autre aide IA.",
      monthly:
        "Les limites de Pro se réinitialisent au renouvellement de ton forfait (avec le forfait de 3 mois, chaque mois le jour où il a commencé) : {list}.",
      monthlyItem: "{label} : {pro} avec Pro",
      trial:
        "L'essai Pro de {days} jours a son propre quota pour toute la durée de l'essai : {list}.",
      trialItem: "{count} {label}",
      kept: "CV, versions adaptées comprises sauf avec Free : {freeResumes} avec Free, {proResumes} avec Pro et pendant l'essai. Candidatures suivies : {freeApplications} avec Free, {proApplications} avec Pro et pendant l'essai.",
      uploads:
        "L'import fonctionne toujours : avec Free, ou une fois les lectures par IA épuisées, c'est le lecteur de base qui lit tes fichiers.",
    },
    switch: {
      question: "Puis-je changer la fréquence de paiement ?",
      answer:
        "Pas en cours de période. Annule depuis la page de ton compte et tu gardes Pro jusqu'à la fin de la période payée. Choisis ensuite 2 semaines, 1 mois ou 3 mois sur la page des tarifs. Tout ce que tu as créé reste là.",
    },
    cancelled: {
      question: "Que deviennent mes CV si j'annule ?",
      answer:
        "Rien ne change. Ils restent à toi, et tu peux continuer à les modifier et à les télécharger gratuitement.",
    },
    credit: {
      question: "Et si j'arrive au bout avant le renouvellement de mon forfait ?",
      answer:
        "Avec {pro}, tu peux ajouter du crédit de {min} à {maxUsd} à la fois, en dollars entiers, plus les éventuelles taxes. {buys} : {prices}. Le crédit n'est utilisé qu'une fois épuisé le quota du mois pour la fonction concernée, ou une fois épuisé le budget IA, aux prix affichés au moment de son utilisation. Il est prépayé et non remboursable une fois utilisé, n'expire jamais tant que ton compte existe, ne fonctionne qu'avec un forfait payant (ni Free ni l'essai) et est supprimé si tu supprimes ton compte. Le solde peut atteindre {balance} au maximum.",
    },
  },
} satisfies Translation<Messages["pricing"]>;
