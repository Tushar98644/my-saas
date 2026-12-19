import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  meta: { title: "Compte" },
  heading: "Ton compte",
  skeleton: {
    loading: "Chargement de ton compte…",
    stillLoading: "Toujours en chargement ?",
    reload: "Recharge la page",
  },
  tryAgain: "Réessayer",
  checkConnection: "Vérifie ta connexion, puis réessaie.",
  saveFailed: "Impossible d'enregistrer",
  copied: "Copié",
  view: {
    loadFailed: "Ton compte ne s'est pas chargé",
    settingUp: "Activation de ton forfait {plan}",
    settingUpNew: "Activation de ton nouveau forfait",
    checkout: "Direction le paiement pour {plan}",
    signIn: "Se connecter",
  },
  arrival: {
    thanks: "Merci pour ton passage à un forfait supérieur !",
    thanksDetail: "Ton nouveau forfait peut mettre une minute à apparaître.",
    cancelled: "Paiement annulé",
    nothingCharged: "Rien n'a été facturé.",
    credit: "Merci ! Ton crédit arrive.",
    creditDetail: "Il peut mettre une minute à apparaître ici.",
    goBack: "Revenir",
    testMode: "Mode test : tu es de retour sur Free.",
  },
  tabs: {
    label: "Compte",
    plan: "Abonnement",
    preferences: "Préférences",
    profile: "Profil",
    // Under each tab's name in the side menu, from lg up.
    about: {
      plan: "Ton abonnement, ton usage et tes paiements",
      preferences: "Recherche d'emploi et e-mails",
      profile: "Tes infos et tes données",
    },
  },
  plan: {
    eyebrow: "Ton forfait",
    srTitle: "Ton forfait : ",
    pills: {
      current: "Forfait actuel",
      failed: "Paiement refusé",
      ends: "Se termine le {day}",
      trialLeft: "Essai · {left}",
      trial: "Essai",
      active: "Actif",
      setToEnd: "Fin programmée",
    },
    endsToday: "se termine aujourd'hui",
    daysLeft: { one: "{count} jour restant", other: "{count} jours restants" },
    per: { "2week": "/2 semaines", month: "/mois", "3month": "/3 mois" },
    nothingMore: "Plus rien à payer",
    from: "à partir du {day}",
    until: "jusqu'au {day}",
    renews: "renouvelé le {day}",
    heldTitle: "Ton dernier paiement n'est pas passé",
    heldDetail: "Tu es sur Free pour l'instant. Mets ta carte à jour pour récupérer ton forfait.",
    held: "{title}. {detail}",
    free: "Free comprend {fixes} corrections de ligne et {tailors} versions adaptées par mois.",
    tryPro: "Essaie {pro} : {trial}",
    trialSentence: {
      month: "{price} pour {days} jours, puis {plan} par mois.",
    },
    trialEnding:
      "Ton essai se termine le {day} et {name} ne démarrera pas, donc tu ne paieras rien de plus.",
    trialStarts: {
      "2week":
        "Tu as payé {trial} pour l'essai. Le {day}, {name} démarre à {price} toutes les 2 semaines. On te prévient la veille.",
      month:
        "Tu as payé {trial} pour l'essai. Le {day}, {name} démarre à {price} par mois. On te prévient la veille.",
      "3month":
        "Tu as payé {trial} pour l'essai. Le {day}, {name} démarre à {price} tous les 3 mois. On te prévient la veille.",
    },
    endsOn:
      "Ton forfait se termine le {day}, et ton compte passe alors sur Free. Tu ne seras plus facturé.",
    setToEnd:
      "Ton forfait va se terminer, et ton compte passera alors sur Free. Tu ne seras plus facturé.",
    renewsOn: {
      "2week":
        "Ton forfait est renouvelé le {day} à {price} toutes les 2 semaines. Annule quand tu veux d'ici là.",
      month:
        "Ton forfait est renouvelé le {day} à {price} par mois. Annule quand tu veux d'ici là.",
      "3month":
        "Ton forfait est renouvelé le {day} à {price} tous les 3 mois. Annule quand tu veux d'ici là.",
    },
    renewsEach: {
      "2week": "Ton forfait est renouvelé toutes les 2 semaines à {price}. Annule quand tu veux.",
      month: "Ton forfait est renouvelé chaque mois à {price} par mois. Annule quand tu veux.",
      "3month": "Ton forfait est renouvelé tous les 3 mois à {price}. Annule quand tu veux.",
    },
    longer: "Paie tous les 3 mois : {price} pour 3 mois.",
    longerSaves: "Paie tous les 3 mois : {price}, {saved} de moins qu'au mois.",
    how: {
      trial:
        "Un forfait ne peut pas changer de durée en cours de période. Annule ton essai, puis choisis 3 mois sur la page des tarifs une fois qu'il est terminé.",
      trialBefore:
        "Un forfait ne peut pas changer de durée en cours de période. Annule ton essai avant le {day}, puis choisis 3 mois sur la page des tarifs une fois qu'il est terminé.",
      paid: "Un forfait ne peut pas changer de durée en cours de période. Annule, puis choisis 3 mois sur la page des tarifs à la fin de ta période en cours.",
      paidBefore:
        "Un forfait ne peut pas changer de durée en cours de période. Annule avant le {day}, puis choisis 3 mois sur la page des tarifs à la fin de ta période en cours.",
    },
    updateCard: "Mettre à jour la carte",
    howToSwitch: "Comment changer",
    testMode: "Mode test",
    testModeLine: "Annuler ou mettre à jour ta carte te ramène sur Free.",
    compare: "Comparer les forfaits",
    tryFor: "Essaie {plan} pour {price}",
    upgradeTo: "Passer à {plan}",
    resumeTrial: "Reprendre l'essai",
    resumePlan: "Reprendre le forfait",
    change: "Changer de forfait",
    cancelTrial: "Annuler l'essai",
    cancelPlan: "Annuler le forfait",
  },
  usage: {
    title: "Utilisation",
    meters: {
      tailor: "Versions adaptées",
      letter: "Lettres et réponses",
      fix: "Corrections de ligne",
      import: "Lectures de CV par l'IA",
      draft: "Brouillons avec Otto",
    },
    trialEnds: "Cet essai · se termine le {day}",
    trial: "Cet essai",
    monthResets: "Ce mois-ci · remis à zéro le {day}",
    month: "Ce mois-ci",
    allUsed: "Tout est utilisé pour l'instant.",
    allUsedTrial: "Tout est utilisé. Tu en auras plus à la fin de l'essai, le {day}.",
    allUsedOn: "Tout est utilisé. Tu en auras plus le {day}.",
    used: "{used} sur {limit} utilisés",
    of: "sur {limit}",
    proOnly:
      "Les lettres, les lectures de CV par l'IA et plus d'adaptations sont inclus dans {pro}.",
    hideRest: "Masquer les autres limites",
    showRest: "Afficher toutes les limites",
    basicReader:
      "Les imports continuent de fonctionner après les lectures par l'IA, avec le lecteur de base.",
  },
  credit: {
    title: "Crédit",
    neverExpires: "N'expire jamais",
    about: {
      one: "environ {count} version adaptée",
      other: "environ {count} versions adaptées",
    },
    none: "Pas encore de crédit",
    usable: "Utilisé seulement quand ce qui est inclus ce mois-ci est épuisé.",
    waits:
      "Le crédit fonctionne sur {pro}, une fois l'éventuel essai terminé. Ton solde attend jusque-là.",
    add: "Ajouter du crédit",
    buys: "{price} = {list}",
    or: "{list} ou {last}",
    from: "{buys}. À partir de {min}, en dollars entiers.",
    hideHistory: "Masquer l'historique du crédit",
    showHistory: "Afficher l'historique du crédit",
    historyFailed: "Ton historique de crédit ne s'est pas chargé",
    nothing: "Rien pour l'instant.",
    added: "Crédit ajouté",
    takenBack: "Crédit repris après un remboursement",
    aiHelp: "Aide de l'IA",
    labels: {
      tailor: { one: "{count} version adaptée", other: "{count} versions adaptées" },
      letter: { one: "{count} lettre", other: "{count} lettres" },
      fix: { one: "{count} correction de ligne", other: "{count} corrections de ligne" },
      import: { one: "{count} lecture de CV par l'IA", other: "{count} lectures de CV par l'IA" },
      draft: { one: "{count} brouillon avec Otto", other: "{count} brouillons avec Otto" },
    },
  },
  payment: {
    title: "Moyen de paiement",
    ending: "{brand} se terminant par {last4}",
    expires: "Expire le {date}",
    lastCard: "La carte de ton dernier paiement",
    keptBy: "Ta carte est conservée par Dodo Payments.",
    merchant:
      "Facturé par Dodo Payments, notre marchand officiel (merchant of record). Les prélèvements apparaissent sous le nom DODOPAY sur ton relevé.",
  },
  history: {
    title: "Historique de facturation",
    loadFailed: "Tes paiements ne se sont pas chargés",
    none: "Pas encore de paiements.",
    date: "Date",
    item: "Article",
    amount: "Montant",
    status: "Statut",
    invoice: "Facture",
    plusTax: "plus taxes éventuelles",
    invoiceFailed: "Impossible de télécharger cette facture",
    download: "Télécharger la facture de {item}, {date}",
    statuses: {
      paid: "Payé",
      processing: "En cours",
      failed: "Échoué",
      refunded: "Remboursé",
      upcoming: "À venir",
    },
  },
  status: {
    pickUp: "Reprendre là où tu en étais",
    dashboard: "Aller au tableau de bord",
    stillShowing: "Toujours {plan} affiché ?",
    checkAgain: "Vérifier à nouveau",
    slowFree:
      "Les paiements peuvent mettre quelques minutes à nous parvenir. Vérifie à nouveau bientôt, ou écris à <link>{email}</link>.",
    slowPaid:
      "Les paiements peuvent mettre quelques minutes à nous parvenir, alors vérifie à nouveau bientôt. Si ta carte a été refusée, tu restes sur {plan} : mets ta carte à jour ci-dessous et réessaie, ou écris à <link>{email}</link>.",
    finishing: "Finalisation de ton changement de forfait",
    finishingDetail:
      "Ton nouveau forfait peut mettre une minute à apparaître. Cette page vérifie à nouveau toute seule.",
  },
  preferences: {
    jobSearch: "Recherche d'emploi",
    jobSearchIntro:
      "Où tu peux travailler et ce que tu cherches, pour qu'Emplois affiche d'abord les bonnes offres.",
  },
  work: {
    title: "Où tu peux travailler",
    intro:
      "Où tu vis, ton fuseau horaire et tes besoins de visa. Emplois signale les offres qui disent ne pas pouvoir t'embaucher, et peut les masquer. Toi seul peux voir ceci.",
    loadFailed: "Ton profil de travail ne s'est pas chargé",
  },
  lookingFor: {
    title: "Ce que tu cherches",
    intro:
      "Le poste, le niveau et le lieu qu'Emplois met en avant. Déduits de ton CV tant que tu n'as pas choisi.",
    loadFailed: "Ce que tu cherches ne s'est pas chargé",
    change: "Touche une partie pour la modifier. Tout s'enregistre au fur et à mesure.",
    pick: "Touche une partie pour choisir un poste et un niveau. Tout s'enregistre au fur et à mesure.",
  },
  // The switch for optional emails, in the Reminders group (components/notifications/email-updates.tsx).
  emailUpdates: {
    label: "M'envoyer mes nouvelles correspondances chaque semaine",
    hint: "Tes nouvelles correspondances le lundi, et de rares conseils, comme celui de janvier. Tu peux arrêter ici ou depuis n'importe quel e-mail.",
    on: "Les e-mails de correspondances sont activés.",
    off: "Les e-mails de correspondances sont désactivés.",
  },
  profile: {
    title: "E-mail et connexion",
    google:
      "Tu te connectes avec Google ou avec un code à 6 chiffres envoyé à cet e-mail. Pas de mot de passe.",
    code: "Tu te connectes avec un code à 6 chiffres envoyé à cet e-mail. Pas de mot de passe.",
    signOut: "Se déconnecter",
    signOutFailed: "Impossible de te déconnecter",
    signedOut: "Tu es déconnecté.",
  },
  data: {
    title: "Tes données",
    intro:
      "Un fichier ZIP avec les CV enregistrés dans ton compte, tes lettres, réponses et messages, et les offres que tu suis.",
    download: "Télécharger mes données",
    failed: "Impossible de télécharger tes données",
  },
  deleteAccount: {
    title: "Supprimer le compte",
    intro: "Supprime ton compte et tout ce qui y est enregistré. C'est irréversible.",
    alsoCancels: "Cela annule aussi ton forfait.",
    downloadFirst: "Télécharge tes données d'abord si tu veux les garder.",
    failed: "Impossible de supprimer ton compte",
    dialogTitle: "Supprimer ton compte ?",
    dialogIntro:
      "Cela supprime ton compte, les CV sauvegardés dessus et ton historique d'utilisation. C'est irréversible.",
    cancel: "Annuler",
    cancelsPlan: "Cela annule aussi ton forfait",
    endsNow: "Ton forfait payant se termine immédiatement, et tu ne seras plus facturé.",
    credit: "Ton crédit de {credit} est supprimé avec et ne pourra plus être utilisé.",
    browser: "Les CV enregistrés dans ce navigateur sont aussi effacés.",
    word: "SUPPRIMER",
    type: "Tape <b>{word}</b> pour confirmer",
  },
  extension: {
    title: "Extension Chrome",
    connected:
      "Connectée depuis le {date}. Elle compare les offres d'emploi à ton CV directement sur la page, et les enregistre dans ton tableau.",
    connectedIn:
      "Connectée dans {count} navigateurs depuis le {date}. Elle compare les offres d'emploi à ton CV directement sur la page, et les enregistre dans ton tableau.",
    pitch:
      "Vois comment ton CV correspond à n'importe quelle offre d'emploi, enregistre des offres dans ton tableau et remplis tes candidatures en un clic.",
    disconnected: "Otto pour Chrome est déconnecté",
    everyBrowser: "Dans tous les navigateurs où il était.",
    disconnectFailed: "Impossible de le déconnecter",
    disconnect: "Déconnecter",
    soon: "Bientôt",
    soonStore: "Bientôt sur le Chrome Web Store.",
    add: "Ajouter à Chrome",
    connect: {
      meta: "Connecter l'extension Otto",
      title: "Connecter l'extension Otto",
      doneTitle: "Otto est sur ta recherche d'emploi",
      intro:
        "Un seul geste relie l'extension à ton compte, pour que le badge compare les offres à ton CV.",
      doneIntro:
        "Ouvre n'importe quelle offre d'emploi. Le badge d'Otto montre comment ton CV correspond, et si tu peux accepter le poste, avant même que tu lises un mot.",
      checkingAccount: "Vérification de ton compte",
      looking: "Recherche de l'extension",
      connecting: "Connexion",
      missing: "L'extension Otto n'est pas encore dans ce navigateur",
      added: "Je l'ai ajoutée",
      missingStore:
        "Ajoute l'extension à Chrome, puis reviens sur cet onglet. Si tu viens de l'ajouter, recharge cette page.",
      missingSoon:
        "Otto pour Chrome arrive bientôt sur le Chrome Web Store. Si tu l'as déjà, recharge cette page.",
      failed: "La connexion n'a pas abouti",
      tryAgain: "Réessayer",
      connectedAs: "Connecté en tant que {email}",
      steps: {
        open: {
          title: "Ouvre une offre",
          text: "Le badge d'Otto montre ta compatibilité tout seul.",
        },
        fill: {
          title: "Lance la candidature",
          text: "Appuie sur Remplir avec Otto (Pro). Tes infos et ton CV s'ajoutent.",
        },
        send: {
          title: "Vérifie et envoie",
          text: "Relis chaque réponse, puis clique toi-même sur Envoyer.",
        },
      },
      allSites: {
        title: "Laisse Otto s'ouvrir tout seul sur chaque site d'emploi",
        text: "Un clic dans une petite fenêtre d'Otto. Ensuite Otto apparaît sur les offres de n'importe quel site et reste discret ailleurs.",
        button: "Activer",
        on: "Otto s'ouvre tout seul sur chaque site d'emploi.",
      },
      matches: "Voir tes offres",
      close: "Fermer cet onglet",
    },
  },
} satisfies Translation<Messages["account"]>;
