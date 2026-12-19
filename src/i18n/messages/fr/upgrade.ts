import type { Messages } from "..";
import type { Translation } from "../../types";

// The upgrade and add-credit dialogs, in French.
export default {
  otto: {
    pitch:
      "Toutes les offres compatibles, Remplir avec Otto sur les formulaires et plus d'aide d'Otto chaque mois.",
    billingOff:
      "Les paiements ne sont pas encore activés, mais tu peux quand même nous écrire au sujet d'un forfait.",
    biggest: "Tu es sur {plan}, le plus grand forfait en vente ici. Écris-nous s'il te faut plus.",
    hasMore: "{line} {plan} en a plus.",
  },
  title: {
    reached: {
      month: "Tu as atteint la limite de ce mois-ci",
      trial: "Tu as atteint la limite de cet essai",
    },
    onPlan: "Tu es sur {plan}",
    updateCard: "Mets ta carte à jour",
    upgradeTo: "Passer à {plan}",
    choose: "Choisis ton forfait",
    trial: "Essaie {plan} pendant {days} jours",
  },
  resets: "Elle se renouvelle {when}. Besoin de plus d'ici là ? Écris-nous.",
  resetsCredit:
    "Elle se renouvelle {when}. Besoin de plus d'ici là ? Ajoute du crédit, ou écris-nous.",
  cancelAnytime: "Annule quand tu veux depuis ton compte.",
  inPlace: "Ton abonnement change sur place : tu ne paies que la différence, jamais deux fois.",
  creditFrom: "Ou ajoute du crédit à partir de {min} : {buys}.",
  balance: "Ton solde : {balance}.",
  replace:
    "Ou remplace « {title} » par le nouveau. L'ancien attend dans Récemment supprimés pendant {days} jours, dans ce navigateur seulement.",
  buttons: {
    addCredit: "Ajouter du crédit",
    replace: "Le remplacer",
    notNow: "Pas maintenant",
    close: "Fermer",
    emailUs: "Nous écrire",
    back: "Retour",
    manageBilling: "Gérer le paiement",
  },
  toast: {
    alreadyOn: "Tu es déjà sur {plan}.",
    backOn: "Tu es sur {plan}. On reprend là où tu en étais.",
  },
  trial: {
    notice: "{plan} démarre maintenant et ton essai {trialPlan} se termine. {charge}",
    charge:
      "Tu paies {price} (plus les taxes éventuelles) tout de suite, sur ta carte enregistrée. Les {trial} de l'essai ne sont pas déduits.",
    paymentIssue:
      "Ton dernier paiement n'est pas passé, donc tu es sur Free pour l'instant. Mets ta carte à jour dans Gérer le paiement pour récupérer ton forfait.",
    resumeTrial:
      "Ton essai va se terminer. Reprends-le dans Gérer le paiement, puis démarre {plan}.",
    resumePlan:
      "Ton forfait va se terminer. Reprends-le dans Gérer le paiement pour changer de forfait.",
  },
  offer: {
    howOften: "Fréquence de paiement",
    intervals: { "2week": "2 semaines", month: "1 mois", "3month": "3 mois" },
    spoken: { "2week": "toutes les 2 semaines", month: "par mois", "3month": "tous les 3 mois" },
    per: { "2week": "/2 semaines", month: "/mois", "3month": "/3 mois" },
    current: "Forfait actuel",
    popular: "Le plus choisi",
    save: "{amount} d'économie",
    // Under the plan picker's button.
    noCommitment: {
      trial: "Sans engagement. Annulez à tout moment avant la fin de l'essai.",
      plan: "Sans engagement. Annulez à tout moment depuis votre compte.",
    },
    monthlyOnly: "Vendu au mois uniquement, pour l'instant.",
    aboutMonth: "Environ {price} par mois.",
    highlight: {
      month: "{count} {label} par mois",
      trial: "{count} {label} pendant l'essai",
    },
    labels: {
      fix: "corrections de ligne",
      tailor: "versions adaptées",
      letter: "lettres de motivation et réponses",
      import: "lectures par l'IA d'un CV importé",
      draft: "brouillons Créer avec Otto",
    },
    // Pro's card, in the pricing page's words.
    // The plan picker: each plan's one line, and the side panel's heading.
    summary: {
      pro: "Toutes les offres compatibles, et des formulaires remplis pour toi.",
    },
    gets: "Ce que {plan} t'apporte",
    proPoints: {
      tailor: "Otto adapte ton CV à chaque offre et écrit tes lettres de motivation",
      apply:
        "Remplir avec Otto remplit les formulaires de candidature, et Rédiger avec Otto écrit les réponses",
      jobs: "Des offres ouvertes associées à ton CV, avec filtres et offres enregistrées",
      links: "Le lien pour postuler de chaque offre",
    },
    tryPlan: "Essaie {plan} pendant {days} jours pour {price}",
    upgradeTo: "Passer à {plan}",
    startNow: "Démarrer {plan} maintenant",
    // The trial card's price, big, then its terms under it.
    trialFor: "pendant {days} jours",
    trialThen: "Puis {planPrice} {perInterval}.",
    trialSentence:
      "{price} pendant {days} jours, puis {planPrice} {perInterval}. Annule quand tu veux avant la fin de l'essai.",
    perInterval: {
      "2week": "toutes les 2 semaines",
      month: "par mois",
      "3month": "tous les 3 mois",
    },
    endsTrial: "Met fin aujourd'hui à ton essai {trialPlan} et démarre {plan} à {priceLabel}.",
    monthly: "{price} par mois. Annule quand tu veux.",
    twoWeeks: "{price} toutes les 2 semaines. Annule quand tu veux.",
    threeMonths:
      "{price} tous les 3 mois, soit environ {perMonth} par mois. {saved} de moins qu'en payant au mois.",
    threeMonthsFlat: "{price} tous les 3 mois. Annule quand tu veux.",
  },
  billing: {
    testMode: "Mode test",
    mockPlan: "Aucun vrai paiement. Ton forfait change tout de suite.",
    offTitle: "Les paiements ne sont pas encore actifs",
    off: "Tu veux un forfait payant maintenant ? Écris à <link>{email}</link> et on s'en occupe.",
  },
  credit: {
    title: "Ajouter du crédit",
    description:
      "Utilisé seulement quand ce qui est inclus dans le mois est épuisé. Il n'expire jamais tant que ton compte existe.",
    amount: "Montant",
    other: "Autre",
    amountLabel: "Montant en dollars",
    hint: "En dollars entiers, de {min} à {max}.",
    add: "Ajouter {amount}",
    pick: "Choisis un montant en dollars entiers de {min} à {max}.",
    room: "Ton solde peut aller jusqu'à {cap}, tu peux donc ajouter jusqu'à {room} maintenant.",
    full: "Ton solde peut aller jusqu'à {cap}. Utilises-en une partie, puis ajoutes-en.",
    failed: "Impossible d'ajouter du crédit",
    balanceNow: "Ton solde maintenant : {balance}.",
    mock: "Aucun vrai paiement. Le crédit est ajouté tout de suite.",
    tax: "Plus les taxes éventuelles au paiement. Prépayé, et non remboursable une fois utilisé.",
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "versions adaptées",
      letter: "lettres",
      fix: "corrections de ligne",
      import: "lectures de CV par l'IA",
      draft: "brouillons Créer avec Otto",
    },
  },
} satisfies Translation<Messages["upgrade"]>;
