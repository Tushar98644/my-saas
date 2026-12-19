import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  signOff: "{mascot}, de {brand}",
  linkLine: "{label} : {url}",
  unsubscribe: "Se désabonner",
  unsubscribeLine: "Désabonne-toi en un clic : {url}",
  emailSettings: "Réglages des e-mails",
  signInCode: {
    subject: "Ton code Otto Sensei : {token}",
    lead: "Ton code Otto Sensei est",
    expires: "Il expire dans 10 minutes.",
    ignore: "Si tu ne l'as pas demandé, tu peux ignorer cet e-mail.",
  },
  trialEnding: {
    subject: "Ton essai {plan} se termine le {day}",
    at: "{day} à {time}",
    price: { "2week": "{price}/2 semaines", month: "{price} par mois", "3month": "{price}/3 mois" },
    lead: "Petit rappel : ton essai {plan} se termine le {when}.",
    charge:
      "Ensuite, {plan} coûte {price} (en dollars américains, plus la taxe sur les ventes ou la TVA de ton pays) jusqu'à ce que tu annules. Si tu veux garder {plan}, tu n'as rien à faire.",
    cancel:
      "Si tu ne veux pas continuer, tu peux annuler à tout moment avant cette date depuis la page de ton compte, et rien de plus ne te sera facturé.",
    account: "Ton compte",
    button: "Aller à ton compte",
    footer:
      "Tu reçois cet e-mail parce que ton essai {plan} se termine bientôt. C'est un avis de facturation, il arrive donc même si les e-mails de rappel sont désactivés.",
  },
  processorNotice: {
    subject: "Dodo Payments encaisse les paiements de {brand} à partir du {day}",
    intro:
      "Un petit avis sur les paiements : Dodo Payments gère désormais le paiement de {brand} à la place de Paddle, et encaisse les paiements réels à partir du {day}.",
    reseller:
      "Dodo Payments est notre revendeur en ligne et marchand officiel (merchant of record). Il encaisse le paiement quand tu achètes un plan, et gère les reçus, la taxe sur les ventes ou la TVA, les remboursements et l'assistance de facturation.",
    data: "Quand tu lances un paiement, nous envoyons à Dodo Payments l'e-mail de ton compte, notre identifiant aléatoire de ton compte et le plan que tu choisis, les mêmes informations que Paddle recevait. Dodo Payments traite tes données de paiement selon sa propre politique de confidentialité.",
    nothing:
      "Tu n'as rien à faire. Tout ce que tu as créé dans {brand} reste tel quel, et nos prix ne changent pas.",
    updated:
      "Nous avons mis à jour nos conditions, notre politique de confidentialité et notre page sur les remboursements en conséquence :",
    terms: "Conditions",
    privacy: "Politique de confidentialité",
    refunds: "Remboursements",
    questions: "Des questions ? Écris à {email}.",
    footer:
      "Tu reçois cet e-mail parce que tu as un compte {brand}. C'est un avis unique sur un changement de nos conditions et de notre politique de confidentialité, il arrive donc même si les autres e-mails sont désactivés.",
  },
  unsubscribePage: {
    title: "Se désabonner",
    invalid: "Ce lien n'est plus valide. Otto n'envoie plus ces e-mails.",
    failed: "Impossible de désactiver ces e-mails. Réessaie.",
    lists: {
      reminders: {
        name: "E-mails de rappel de relance",
        ask: "Désactiver les e-mails de rappel de relance ? Tes dates de relance restent sur ton tableau de candidatures.",
        press: "Désactiver les e-mails de rappel",
        done: "C'est fait. Tu ne recevras plus d'e-mails de rappel de relance. Tes dates de relance restent sur ton tableau de candidatures.",
      },
      jobs: {
        name: "L'e-mail hebdomadaire des emplois",
        ask: "Arrêter l'e-mail hebdomadaire sur les nouveaux emplois qui correspondent à ton CV ? L'onglet Emplois les affiche toujours.",
        press: "Arrêter l'e-mail hebdomadaire",
        done: "C'est fait. Tu ne recevras plus l'e-mail hebdomadaire des emplois. Les nouvelles correspondances s'affichent dans l'onglet Emplois.",
      },
      tips: {
        name: "Conseils et rappels",
        ask: "Arrêter les e-mails de conseils et de rappels, comme le mot quand les corrections de ligne de Free reviennent ? Les avis de facturation d'un essai arrivent toujours.",
        press: "Arrêter conseils et rappels",
        done: "C'est fait. Tu ne recevras plus d'e-mails de conseils et de rappels.",
      },
      views: {
        name: "E-mails de vues",
        ask: "Arrêter les e-mails de vues ? Otto ne les envoie plus.",
        press: "Arrêter les e-mails de vues",
        done: "C'est fait. Tu ne recevras plus d'e-mails de vues.",
      },
      career: {
        name: "E-mails du journal de carrière",
        ask: "Arrêter les e-mails du journal de carrière ? Otto ne les envoie plus.",
        press: "Arrêter les e-mails du journal",
        done: "C'est fait. Tu ne recevras pas d'e-mails du journal de carrière.",
      },
      updates: {
        name: "E-mails de correspondances",
        ask: "Arrêter l'e-mail hebdomadaire de correspondances et les messages occasionnels d'Otto ? Tes correspondances restent dans Emplois.",
        press: "Arrêter ces e-mails",
        done: "C'est fait. Tu ne recevras plus ces e-mails. Tu peux les réactiver dans les réglages de ton compte.",
      },
    },
  },
  // The optional emails, only for accounts that opted in (lib/notifications/updates-emails.ts).
  updates: {
    reason:
      "Tu reçois cet e-mail parce que tu as demandé à {brand} de t'envoyer tes nouvelles correspondances.",
    trial: "Essaie Pro pour {price} pendant {days} jours",
    weekly: {
      subject: {
        one: "Une nouvelle offre te correspond cette semaine",
        other: "{count} nouvelles offres te correspondent cette semaine",
      },
      lead: {
        one: "Une offre publiée cette semaine correspond à ton CV.",
        other: "{count} offres publiées cette semaine correspondent à ton CV.",
      },
      closest: { one: "Voici la plus proche.", other: "Voici les {count} plus proches." },
      more: {
        one: "+{count} autre correspondance avec Pro.",
        other: "+{count} autres correspondances avec Pro.",
      },
      tailor: "Adapter ton CV",
      post: "Voir l'offre",
      remote: "Télétravail",
      button: "Voir tes correspondances",
    },
    january: {
      subject: "Janvier, la semaine où l'on cherche le plus un emploi",
      lead: "Les recrutements reprennent après les fêtes, et c'est la semaine où le plus de gens se mettent à chercher.",
      here: "Voici tes correspondances les plus proches en ce moment.",
      none: "Ouvre Emplois pour voir ce qui correspond à ton CV aujourd'hui.",
      button: "Voir tes correspondances",
    },
  },
  jobs: {
    title: {
      one: "{count} nouvelle correspondance cette semaine",
      other: "{count} nouvelles correspondances cette semaine",
    },
    job: "{title} chez {company}",
    andMore: "{names} et {count} autres.",
    pair: "{first} et {second}.",
    single: "{name}.",
    free: "Avec Free, Emplois affiche tes correspondances les plus proches.",
    alert: {
      one: "{count} nouvelle offre pour « {name} »",
      other: "{count} nouvelles offres pour « {name} »",
    },
  },
  companyAlerts: {
    confirm: {
      subject: "Confirme tes e-mails d'offres chez {company}",
      lead: "Appuie sur le bouton et on t'écrira quand {company} publiera de nouvelles offres, au plus une fois par jour.",
      ignore: "Tu n'as rien demandé ? Ignore cet e-mail et tu ne recevras rien d'autre.",
      button: "Confirmer",
      reason:
        "Tu reçois ceci parce que cette adresse a été saisie sur la page des offres de {company} de {brand}.",
    },
    digest: {
      subject: {
        one: "{count} nouvelle offre chez {company}",
        other: "{count} nouvelles offres chez {company}",
      },
      subjectMany: {
        one: "{count} nouvelle offre dans les entreprises que tu suis",
        other: "{count} nouvelles offres dans les entreprises que tu suis",
      },
      lead: "Nouvelles depuis le dernier e-mail. Vérifie si ton CV correspond avant de postuler.",
      match: "Voir si ça matche",
      post: "Voir l'offre",
      remote: "Télétravail",
      button: "Toutes les offres de {company}",
      reason:
        "Tu reçois ceci parce que tu as demandé à {brand} de t'envoyer les nouvelles offres de ces entreprises.",
    },
    page: {
      confirmTitle: "Confirmer les e-mails d'offres",
      confirmAsk:
        "Recevoir un e-mail quand {company} publie de nouvelles offres, au plus une fois par jour ?",
      confirmPress: "Oui, écrivez-moi",
      confirmDone: "C'est fait. On t'écrira quand {company} publiera de nouvelles offres.",
      stopTitle: "Arrêter les e-mails d'offres",
      stopAsk: "Arrêter tous les e-mails d'offres d'entreprises envoyés à cette adresse ?",
      stopPress: "Se désabonner",
      stopDone: "C'est fait. Tu ne recevras plus d'e-mails d'offres d'entreprises de notre part.",
      invalid: "Ce lien n'est plus valable.",
      failed: "Un problème est survenu. Réessaie.",
    },
  },
} satisfies Translation<Messages["emails"]>;
