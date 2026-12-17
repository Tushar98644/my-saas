import type { Messages } from "..";
import type { Translation } from "../../types";

// The free tools hub, in French; button names in Claude and ChatGPT stay as those apps show them.
export default {
  meta: {
    title: "Outils gratuits pour chercher un emploi, sans compte",
    description:
      "Des outils gratuits pour ta recherche d'emploi, sans compte : vérifie ton CV et ses lignes, compare-le à une offre et utilise des modèles et exemples gratuits.",
    baseDescription:
      "Des outils gratuits pour ta recherche d'emploi, sans compte : compare ton CV à une offre et utilise des modèles et des exemples de CV gratuits par métier.",
  },
  crumb: "Outils gratuits",
  eyebrow: "Sans compte ni carte",
  title: "Des outils gratuits pour",
  titleEm: "ta recherche d'emploi",
  intro:
    "Vérifie ton CV, teste ses lignes et compare-le à une offre d'emploi. Les outils de cette page marchent sans compte et sans carte.",
  baseIntro:
    "Compare ton CV à une offre d'emploi et utilise des modèles et des exemples gratuits. Les outils de cette page marchent sans compte et sans carte.",
  seekersTitle: "Pour les candidats",
  hiringTitle: "Pour les fondateurs et les recruteurs",
  comesWith: "Inclus dans {pro}",
  tools: {
    resumeChecker: {
      name: "Vérificateur de CV",
      text: "Importe ton CV pour voir le texte que les logiciels de recrutement en lisent, avec une raison claire pour chaque problème.",
    },
    bulletChecker: {
      name: "Vérificateur de lignes de CV",
      text: "Colle les lignes de ton CV pour voir celles qui commencent mollement, n'ont ni chiffre ni résultat, ou sont trop longues.",
    },
    aiResumeCheck: {
      name: "Mon CV sonne-t-il comme une IA ?",
      text: "Colle ton CV pour repérer les mots et tics qui font penser qu'un chatbot l'a écrit, avec une raison pour chacun.",
    },
    jobMatch: {
      name: "Test de compatibilité",
      text: "Colle ton CV et une offre d'emploi ou son lien pour voir quelles compétences de l'offre ton CV montre.",
    },
    resumeTemplates: {
      name: "Modèles de CV",
      text: "{freeFormats} se téléchargent gratuitement en PDF, sans compte. Les {proCount} autres formats viennent avec {pro}.",
    },
    resumeExamples: {
      name: "Exemples de CV",
      text: "{count} exemples de CV complets par métier, chacun avec des lignes plus fortes, des compétences et les erreurs courantes.",
    },
    salaryCalculator: {
      name: "Calculateur salaire en taux horaire",
      text: "Convertis un salaire annuel en taux horaire, hebdomadaire ou mensuel, ou un taux horaire en salaire, selon tes heures.",
    },
    resignationLetter: {
      name: "Générateur de lettre de démission",
      text: "Indique ton poste, ton entreprise et ton dernier jour, choisis un ton et copie une lettre de démission courte et polie.",
    },
    twoWeeksNotice: {
      name: "Lettre de démission avec préavis",
      text: "Le dernier jour est déjà réglé à deux semaines : choisis un ton et copie une lettre de démission courte et polie.",
    },
    noticePeriod: {
      name: "Calculateur de préavis",
      text: "Indique le jour de ta démission et ton préavis pour voir ton dernier jour de travail et les jours ouvrés restants.",
    },
    interviewEmail: {
      name: "E-mails après un entretien",
      text: "Rédige un remerciement après l'entretien, une relance sans réponse ou un point sur ta candidature, puis copie-le.",
    },
    scamCheck: {
      name: "Cette offre est-elle une arnaque ?",
      text: "Colle une offre ou un message de recruteur pour voir les signaux d'alerte des fausses offres et ce qu'il faut vérifier avant de répondre.",
    },
    jobPostChecker: {
      name: "Vérificateur d'offres d'emploi",
      text: "Colle une offre pour voir comment l'expérience et les compétences qu'elle demande se comparent à des offres ouvertes similaires.",
    },
    hiringSignals: {
      name: "Signaux de recrutement",
      text: "Vois quelles entreprises recrutent en ce moment pour un poste ou une compétence, compté sur leurs propres pages carrières.",
    },
  },
  chrome: {
    title: "Otto pour Chrome",
    intro: "Otto compare les offres d'emploi à ton CV, sur la page même où tu les lis.",
    free: "Gratuit : le badge Otto sur chaque offre, la compatibilité des compétences et Enregistrer dans ton tableau.",
    pro: "Avec {pro} et {max} : la vérification du droit de travailler, Remplir avec Otto, qui remplit les formulaires de candidature à partir de ton CV, et Rédiger avec Otto, qui écrit les réponses à leurs questions.",
    submit:
      "Otto n'appuie jamais sur Envoyer. Tu vérifies chaque formulaire et tu l'envoies toi-même.",
    account: "Nécessite un compte {brand} gratuit.",
    cta: "Ajouter à Chrome",
    soon: "Bientôt sur le Chrome Web Store.",
    newTab: "(s'ouvre dans un nouvel onglet)",
    summary:
      "Une extension Chrome qui compare les offres d'emploi à ton CV, sur la page. Le badge, la compatibilité et Enregistrer sont gratuits ; la vérification du droit de travailler, Remplir avec Otto et Rédiger avec Otto viennent avec {pro} et {max}.",
  },
  mcp: {
    title: "Otto Jobs dans Claude et ChatGPT",
    intro:
      "Otto Jobs est un connecteur gratuit, en lecture seule, pour les assistants IA. Demande des offres ouvertes avec tes propres mots, et chaque réponse renvoie vers l'offre d'origine. Sans connexion.",
    url: "URL du serveur",
    claude: {
      one: "Ouvre les Paramètres, puis Connectors, et choisis « Add custom connector ».",
      two: "Colle l'URL du serveur et laisse l'authentification vide.",
      three: "Dans une conversation, active-le depuis le menu +, sous Connectors.",
      team: "Sur un forfait Team ou Enterprise, c'est un Owner qui l'ajoute.",
    },
    claudeCode: "Dans Claude Code, lance :",
    chatgpt: {
      one: "Ouvre chatgpt.com/plugins, choisis +, puis « Add custom MCP server ».",
      two: "Colle l'URL du serveur et choisis aucune authentification.",
      three: "Choisis « Create as a plugin ».",
      plans: "ChatGPT ne dit pas quels forfaits autorisent les serveurs personnalisés.",
    },
    never:
      "Il ne montre jamais les descriptions de poste : chaque résultat cite sa source et renvoie vers l'offre d'origine.",
    listed: "Référencé sur",
  },
  faqTitle: "Questions fréquentes",
  faq: {
    account: {
      question: "Faut-il un compte pour ces outils ?",
      answer:
        "Non. Les outils de cette page marchent sans compte et sans carte, sauf ceux marqués {pro}. Otto pour Chrome nécessite un compte gratuit.",
    },
    score: {
      question: "Les outils donnent-ils une note à mon CV ?",
      answer:
        "Non. Chaque vérification donne une raison claire au lieu d'une note sur 100, et aucune ne peut promettre un entretien.",
    },
    mcp: {
      question: "Que fait Otto Jobs dans Claude ou ChatGPT ?",
      answer:
        "Il cherche les offres ouvertes sur Otto par poste, compétence, entreprise ou lieu, et renvoie les plus récentes avec des liens vers les offres d'origine. Il est en lecture seule et ne demande aucune connexion.",
    },
  },
} satisfies Translation<Messages["freeTools"]>;
