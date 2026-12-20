import type { Messages } from "..";
import type { Translation } from "../../types";

// The Tools page, in French.
export default {
  h1: "Outils gratuits pour ta recherche d'emploi",
  lede: "De quoi as-tu besoin ? Ces {count} outils marchent sans compte, sauf mention contraire.",
  find: "Trouve un outil",
  findHint: "Trouve un outil, comme arnaque ou salaire",
  kinds: "Types d'outils",
  all: "Tous",
  found: {
    one: "{count} outil trouvé",
    other: "{count} outils trouvés",
  },
  start: "Commence par un de ceux-ci",
  add: "Tu donnes",
  get: "Tu reçois",
  none: "Aucun outil ne correspond à « {words} ».",
  noneIn: "Aucun outil ne correspond à « {words} » dans « {kind} ».",
  lookAll: "Chercher dans tous les outils",
  tryThese: "Essaie un de ces mots :",
  try: {
    resume: "CV",
    pay: "salaire",
    letter: "lettre",
    scam: "arnaque",
  },
  showAll: "Voir les {count} outils",
  note: {
    account: "Compte gratuit",
    accountPro: "Compte gratuit, plus avec Pro",
    pro: "Gratuit, plus avec Pro",
  },
  group: {
    resume: {
      short: "Mon CV",
      title: "Prépare ton CV",
    },
    job: {
      short: "Une offre",
      title: "Vérifie une offre ou une entreprise",
    },
    pay: {
      short: "Mon salaire",
      title: "Fais le point sur ton salaire",
    },
    apply: {
      short: "Postuler",
      title: "Postule et relance",
    },
    leave: {
      short: "Quitter mon poste",
      title: "Pars en bons termes",
    },
  },
  tools: {
    resumeChecker: {
      name: "Vérificateur de CV",
      text: "Importe ton CV. Vois le texte que lit le logiciel de recrutement et ce qu'il faut corriger.",
      find: "ats curriculum note analyser test",
    },
    lineChecker: {
      name: "Vérificateur de lignes de CV",
      text: "Colle tes lignes. Vois lesquelles sont faibles, vagues ou trop longues.",
      find: "puces curriculum phrase grammaire",
    },
    aiCheck: {
      name: "Mon CV sonne-t-il comme une IA ?",
      text: "Colle ton CV. Vois ce qui semble écrit par un chatbot.",
      find: "chatgpt détecteur curriculum robot",
    },
    resumeBuilder: {
      name: "Créateur de CV",
      text: "Pars d'un fichier ou d'une page blanche. Télécharge un PDF propre.",
      find: "curriculum faire créer écrire nouveau",
    },
    resumeTemplates: {
      name: "Modèles de CV",
      text: "Choisis un format. Mets-y ton CV et télécharge un PDF.",
      find: "curriculum design mise en page format",
    },
    resumeExamples: {
      name: "Exemples de CV",
      text: "Choisis ton métier. Lis un CV complet et pars de là.",
      find: "curriculum modèle idées",
    },
    jobMatch: {
      name: "Test de compatibilité",
      text: "Colle ton CV et une offre. Vois quelles compétences correspondent.",
      find: "mots-clés ats score curriculum",
    },
    scamCheck: {
      name: "Cette offre est-elle une arnaque ?",
      text: "Colle une offre ou un message. Vois les signaux d'alerte des fausses offres.",
      find: "fausse fraude recruteur telegram whatsapp sûre",
    },
    jobPostChecker: {
      name: "Vérificateur d'offres d'emploi",
      text: "Colle une offre. Vois comment elle se compare à des offres ouvertes proches.",
      find: "exigences expérience description",
    },
    whoIsHiring: {
      name: "Qui recrute",
      text: "Donne un poste ou une compétence dans Claude ou ChatGPT. Vois qui recrute.",
      find: "entreprises employeurs",
    },
    salaries: {
      name: "Salaires par métier",
      text: "Choisis un métier, un niveau et un pays. Vois ce que paient les offres ouvertes.",
      find: "paie comparer argent",
    },
    salaryCalculator: {
      name: "Calculateur de taux horaire",
      text: "Indique ton salaire. Vois-le à l'heure, au jour, à la semaine, au mois et à l'année.",
      find: "horaire hebdomadaire mensuel convertir argent",
    },
    extension: {
      name: "Otto pour Chrome",
      text: "Ouvre une offre. Vois ta compatibilité sur la page. Avec Pro, il remplit le formulaire.",
      find: "extension navigateur remplir formulaire candidature",
    },
    tracker: {
      name: "Suivi de candidatures",
      text: "Ajoute les offres auxquelles tu as postulé. Retrouve-les toutes sur un tableau.",
      find: "tableur statut liste organiser",
    },
    interviewEmails: {
      name: "E-mails après un entretien",
      text: "Donne quelques détails. Copie un remerciement, une relance ou une demande de nouvelles.",
      find: "lettre message recruteur remerciement",
    },
    aiApps: {
      name: "Chercher un emploi dans Claude et ChatGPT",
      text: "Ajoute Otto Jobs à ton app d'IA. Demande-lui des offres ouvertes.",
      find: "mcp connecteur assistant",
    },
    resignationLetter: {
      name: "Lettre de démission",
      text: "Donne quelques détails. Copie une lettre courte et polie.",
      find: "quitter partir départ e-mail",
    },
    twoWeeksNotice: {
      name: "Lettre de démission avec préavis",
      text: "Donne quelques détails. Copie une lettre qui donne deux semaines de préavis.",
      find: "quitter partir départ e-mail",
    },
    noticePeriod: {
      name: "Calculateur de préavis",
      text: "Indique le jour de ta démission. Vois ton dernier jour de travail.",
      find: "quitter démission date",
    },
  },
  lead: {
    resumeChecker: {
      add: "Ton CV, en PDF ou Word",
      get: "13 vérifications, ce qu'il faut corriger et le texte que lit le logiciel de recrutement",
      action: "Vérifier mon CV",
    },
    jobMatch: {
      add: "Ton CV et une offre",
      get: "Un score sur 100 et les compétences à ajouter",
      action: "Voir ma compatibilité",
    },
    scamCheck: {
      add: "Une offre, une proposition ou un message",
      get: "Ses signaux d'alerte et ce qu'il faut vérifier ensuite",
      action: "Repérer une arnaque",
    },
  },
  preview: {
    resume: {
      readable: "Le texte est lisible",
      email: "Adresse e-mail trouvée",
      column: "Une seule colonne",
      short: "Très peu de texte",
    },
    match: {
      score: "<b>{score}</b> sur 100",
      must: "Indispensables",
      found: "{count} sur {total}",
      add: "Ajoute Copywriting, si tu connais",
    },
    scam: {
      text: "Tu es embauché, <b>sans entretien</b>. Contacte notre responsable RH <b>sur Telegram</b>. Nous allons <b>t'envoyer un chèque</b> pour acheter le matériel.",
      flags: "3 signaux d'alerte",
    },
  },
  ai: {
    pick: "Ton appli",
    copy: "Copier",
    copied: "Copié",
    cantCopy: "Copie impossible",
    selectText: "Sélectionne le texte dans la zone et copie-le depuis là.",
    example: "Un exemple",
    ask: "Trouve des offres d'infirmier en télétravail en France",
    answer: "Voici 3 offres ouvertes.",
    place: "Télétravail, France",
    open: "Ouvrir l'offre",
    jobs: {
      one: "Infirmier diplômé",
      two: "Infirmier en télésanté",
      three: "Coordinateur de soins",
    },
  },
} satisfies Translation<Messages["boardTools"]>;
