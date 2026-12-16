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
    price: { month: "{price} par mois", year: "{price} par an" },
    noticeBody:
      "Il se termine le {when}. Ensuite, {plan} coûte {price}. Tu peux annuler à tout moment avant cette date depuis la page de ton compte.",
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
    invalid:
      "Ce lien n'est plus valide. Otto n'envoie plus ces e-mails ; tes rappels sont dans la cloche de ton tableau de bord.",
    failed: "Impossible de désactiver ces e-mails. Réessaie.",
    lists: {
      reminders: {
        name: "E-mails de rappel de relance",
        ask: "Désactiver les e-mails de rappel de relance ? Tes rappels restent dans la cloche de ton tableau de bord.",
        press: "Désactiver les e-mails de rappel",
        done: "C'est fait. Tu ne recevras plus d'e-mails de rappel de relance. La cloche de ton tableau de bord les garde.",
      },
      jobs: {
        name: "L'e-mail hebdomadaire des emplois",
        ask: "Arrêter l'e-mail hebdomadaire sur les nouveaux emplois qui correspondent à ton CV ? L'onglet Emplois les affiche toujours.",
        press: "Arrêter l'e-mail hebdomadaire",
        done: "C'est fait. Tu ne recevras plus l'e-mail hebdomadaire des emplois. Les nouvelles correspondances s'affichent dans la cloche de ton tableau de bord.",
      },
      tips: {
        name: "Conseils et rappels",
        ask: "Arrêter les e-mails de conseils et de rappels, comme le mot quand les corrections de ligne de Free reviennent ? Les avis de facturation d'un essai arrivent toujours.",
        press: "Arrêter conseils et rappels",
        done: "C'est fait. Tu ne recevras plus d'e-mails de conseils et de rappels.",
      },
      views: {
        name: "E-mails de vues",
        ask: "Arrêter les e-mails quand quelqu'un ouvre les liens de ton CV ? La cloche de ton tableau de bord les affiche toujours.",
        press: "Arrêter les e-mails de vues",
        done: "C'est fait. Tu ne recevras plus d'e-mails de vues. La cloche de ton tableau de bord les garde.",
      },
      career: {
        name: "E-mails du journal de carrière",
        ask: "Arrêter les e-mails du journal de carrière ? Otto ne les envoie plus, et les notes que tu as écrites restent dans ton compte.",
        press: "Arrêter les e-mails du journal",
        done: "C'est fait. Tu ne recevras pas d'e-mails du journal de carrière. Les notes que tu as écrites restent dans ton compte.",
      },
      updates: {
        name: "E-mails de correspondances",
        ask: "Arrêter l'e-mail hebdomadaire de correspondances et les messages occasionnels d'Otto ? Tes correspondances restent dans Emplois.",
        press: "Arrêter ces e-mails",
        done: "C'est fait. Tu ne recevras plus ces e-mails. Tu peux les réactiver dans les réglages de ton compte.",
      },
    },
  },
  followUp: {
    title: "C'est le moment de relancer {company} ?",
    titleBlank: "C'est le moment de relancer ?",
    titleMany: {
      one: "{count} candidature est prête à être relancée",
      other: "{count} candidatures sont prêtes à être relancées",
    },
    days: { one: "{count} jour", other: "{count} jours" },
    sinceInterview:
      "Ton entretien avec {company} remonte à {days}. Un petit mot aide à ne pas être oublié.",
    sinceInterviewBlank: "Ton entretien remonte à {days}. Un petit mot aide à ne pas être oublié.",
    sinceApplied: "Ta candidature chez {company} remonte à {days}. Une petite relance peut aider.",
    thatCompany: "cette entreprise",
    many: "Tu peux relancer {who}. Un petit mot peut aider.",
    applications: { one: "{count} candidature", other: "{count} candidatures" },
    andMore: "{names} et {count} autres",
    pair: "{first} et {second}",
  },
  interviewSoon: {
    title: "Ton entretien avec {company} est {day}",
    titleBlank: "Ton entretien est {day}",
    today: "aujourd'hui",
    tomorrow: "demain",
    onDay: "{weekday}",
    role: "Pour le poste de {role}.",
    advice: "Relis l'offre d'emploi avant d'y aller.",
  },
  views: {
    count: { one: "{count} vue", other: "{count} vues" },
    shareTitle: "Quelqu'un a ouvert le lien de ton CV",
    shareBody: "{link} compte {views} jusqu'ici.",
    namedLink: "Ton lien pour « {name} »",
    resumeLink: "Le lien de ton CV",
    thisWeek: "cette semaine",
    since: "depuis le {day}",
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
} satisfies Translation<Messages["emails"]>;
