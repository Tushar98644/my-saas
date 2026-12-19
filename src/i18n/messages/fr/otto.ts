import type { Messages } from "..";
import type { Translation } from "../../types";

// Otto's lines about limits, plans and errors, in French.
export default {
  comesWithPro: {
    fix: "Plus de corrections de ligne avec Pro.",
    tailor: "L'adaptation est incluse dans Pro.",
    letter: "Les lettres et les réponses sont incluses dans Pro.",
    import: "La lecture par l'IA des fichiers importés est incluse dans Pro.",
    draft: "Créer des brouillons avec moi est inclus dans Pro.",
  },
  tool: {
    resumes: "Free garde {free}. {pro} en garde {proCount}.",
    formats: "Ce format est inclus dans Pro. Free a Classic et Compact.",
    word: "Les téléchargements Word sont inclus dans Pro. Ton téléchargement PDF reste gratuit.",
    tracker: "Free suit jusqu'à {free}.",
    jobs: "Les filtres, les offres enregistrées et toutes les correspondances sont inclus dans Pro.",
    eligibility: "Vérifier d'où une offre peut recruter est inclus dans Pro.",
  },
  resumes: { one: "{count} CV", other: "{count} CV" },
  applications: { one: "{count} candidature", other: "{count} candidatures" },
  labels: {
    fix: "corrections de ligne",
    tailor: "versions adaptées",
    letter: "lettres et réponses",
    import: "lectures par l'IA",
    draft: "brouillons",
  },
  withTrial: "{line} Essaie {plan} pendant {days} jours.",
  reached: {
    month: "Tu as utilisé tes {limit} {label} de ce mois-ci. {reset}",
    trial: "Tu as utilisé tes {limit} {label} de cet essai. {reset}",
  },
  freeUsed: "Tu as utilisé tes {limit} {label} de ce mois-ci. {pro} en a {proLimit} par mois.",
  near: "Oups, tu en es à {used} {label} sur {limit}. {reset}",
  full: {
    resumes: "{plan} garde {limit} CV. Supprimes-en un pour en enregistrer un autre{upsell}.",
    resumesOver:
      "{plan} garde {limit} CV ; tu en as {held}. Supprimes-en {over} pour en enregistrer un autre{upsell}.",
    tracker:
      "{plan} suit {limit} candidatures. Supprimes-en quelques anciennes pour en ajouter d'autres{upsell}.",
    trackerOver:
      "{plan} suit {limit} candidatures ; tu en as {held}. Supprimes-en {over} pour en ajouter une autre{upsell}.",
    upsell: ", ou passe à {plan} pour en avoir {limit}",
  },
  signedOut: "Tu as été déconnecté. Reconnecte-toi pour continuer.",
  writing: {
    none: "Plus de lettres ni de réponses {period}. {reset}",
    left: "Il te reste {left} lettres et réponses sur {limit} {period}.",
  },
  errors: {
    generic: "Un problème est survenu de mon côté. Tu peux réessayer ?",
    aiUnavailable:
      "Je bloque sur celle-ci. Réessaie dans une minute. La plupart de ces ratés ne sont pas décomptés.",
    offline: "On dirait que tu es hors ligne. Ton travail est enregistré dans ce navigateur.",
    rateLimited: "Ça fait beaucoup d'un coup. Laisse-moi une minute pour suivre.",
    notFound: "J'ai cherché partout, mais cette page n'est pas là.",
  },
  upgrade: {
    done: "Tu es maintenant sur {plan}. Tes nouvelles limites s'appliquent tout de suite.",
    trial:
      "Essaie toute mon aide par l'IA : {plan} pendant {days} jours, {price}. Annule avant la fin pour ne rien payer de plus.",
    trialStarted: "Ton essai Pro dure jusqu'au {day}. Au travail.",
  },
  budget: {
    month: "Tu as utilisé le budget IA de ce mois-ci.",
    trial: "Tu as utilisé le budget IA de cet essai.",
    resetsOn: "Il se renouvelle le {day}.",
    resetsWhenRenews: "Il se renouvelle au renouvellement de ton forfait.",
  },
  warnings: {
    fillIn: {
      send: "Remplis {blanks} avant de l’envoyer.",
      sendNumbers: "Remplis {blanks} avant de l’envoyer. Otto n’invente jamais de chiffres.",
      ownWords: "Remplis {blanks} avec tes propres mots avant de l’envoyer.",
      use: "Remplis {blanks} avant de l’utiliser.",
    },
    number: "Mets ton vrai chiffre dans [number], ou retire-le. Otto n’invente jamais de chiffres.",
    verb: "Vérifie « {verb} ». Ton CV dit « {line} ».",
    unbacked: "Vérifie « {phrase} » : toi seul le sais. Garde-le si c’est vrai.",
    cliche: "Remplace {phrases} par tes propres mots. Les recruteurs passent dessus.",
    quote: "« {text} »",
  },
} satisfies Translation<Messages["otto"]>;
