import type { Messages } from "..";
import type { Translation } from "../../types";

// La page pour les étudiants et jeunes diplômés (/students), en français.
export default {
  meta: {
    title: "Outils gratuits de recherche d'emploi pour étudiants",
    description:
      "Outils gratuits pour étudiants et jeunes diplômés : analyse ATS du CV sans inscription, {matches} offres compatibles par jour et {tailor} versions adaptées par mois.",
  },
  crumb: "Étudiants",
  eyebrow: "Pour les étudiants et jeunes diplômés",
  title: "Des outils de recherche d'emploi gratuits pour les étudiants",
  titleEm: "et jeunes diplômés",
  intro:
    "Vois comment les logiciels de recrutement lisent ton CV, trouve des offres qui lui correspondent, adapte-le à une offre et suis ce que tu envoies. Gratuit pour commencer, sans carte et sans limite de durée.",
  action: "Ajouter mon CV",
  actionNote: "L'analyse du CV se fait sans compte. Le reste demande un compte gratuit.",
  toolsTitle: "Ce que tu as gratuitement",
  noAccount: "Sans compte",
  freeAccount: "Compte gratuit",
  tools: {
    checker: {
      title: "Analyse ATS du CV",
      text: "Envoie ton CV en PDF ou Word pour voir le texte que les logiciels de recrutement en tirent et quels contrôles du fichier passent ou échouent.",
    },
    jobs: {
      title: "Des offres adaptées à ton CV",
      text: "Tes {matches} offres les plus compatibles chaque jour, une carte à la fois. Glisse à droite pour garder une offre, à gauche pour passer, et Otto apprend ce qu'il faut écarter.",
    },
    tailor: {
      title: "Ton CV, adapté à une offre",
      text: "Otto corrige les lignes faibles et adapte ton CV à une offre, uniquement avec les faits que tu lui donnes : {tailor} versions adaptées et {fix} corrections de ligne par mois.",
    },
    tracker: {
      title: "Suivi des candidatures",
      text: "Garde toutes tes candidatures sur un seul tableau, avec le CV envoyé, des rappels de relance et les dates d'entretien.",
    },
    templates: {
      title: "Modèles de CV",
      text: "{freeFormats} se téléchargent gratuitement en PDF : une seule colonne de vrai texte, lisible par les logiciels de recrutement.",
    },
    example: {
      title: "Exemple de CV de jeune diplômé",
      text: "Un CV complet d'une page pour un premier emploi, construit sur des projets et un stage, avec les erreurs à éviter.",
    },
  },
  centres: {
    title: "Pour les services carrières",
    intro:
      "Vous pouvez mettre un lien vers cette page depuis votre page d'outils carrière, ou recommander {brand} à vos étudiants. C'est gratuit pour commencer, sans carte et sans limite de durée.",
    blurbTitle: "Une courte description à copier",
    blurbHint: "Collez-la telle quelle sur votre page d'outils, ou adaptez-la.",
    blurb:
      "{brand} ({url}) propose des outils gratuits de recherche d'emploi pour les étudiants et jeunes diplômés. Vérifie comment les logiciels de recrutement lisent ton CV sans créer de compte, puis inscris-toi gratuitement pour voir chaque jour des offres adaptées à ton CV, l'adapter à une offre et suivre tes candidatures.",
    contact: "Des questions, ou un besoin de vos étudiants ? Écrivez à <link>{email}</link>.",
  },
  faqTitle: "Questions d'étudiants",
  faq: {
    free: {
      question: "C'est vraiment gratuit pour les étudiants ?",
      answer:
        "Oui. Le plan Free ne coûte rien, ne demande pas de carte et n'a pas de limite de durée. Il comprend l'analyse du CV, {matches} offres compatibles par jour, {tailor} versions adaptées et {fix} corrections de ligne par mois, {resumes} CV et le suivi des candidatures. {pro} ajoute toutes les offres compatibles et plus d'aide d'Otto, seulement si tu le veux.",
    },
    account: {
      question: "Faut-il un compte ?",
      answer:
        "Pas pour l'analyse du CV : envoie ton fichier et vois ce que lisent les logiciels de recrutement, sans compte ni e-mail. Les offres compatibles, les versions adaptées et le suivi demandent un compte gratuit, pour qu'Otto garde ton CV et tes candidatures.",
    },
    internships: {
      question: "Ça marche pour les stages et un premier emploi ?",
      answer:
        "Oui. Otto lit le niveau de chaque offre, stages compris. Choisis Stage ou Débutant dans Niveau, sur ta carte Ce que tu cherches, pour voir ces offres. L'<link>exemple de CV de jeune diplômé</link> montre un CV construit sur des projets et un stage.",
    },
    data: {
      question: "Que deviennent mon CV et mes données ?",
      answer:
        "L'analyse du CV lit ton fichier puis le supprime. Avec un compte, ton CV et tes candidatures sont gardés pour que tu puisses les modifier et les suivre, et tu peux supprimer ton compte et tout ce qu'il contient quand tu veux. La <link>politique de confidentialité</link> donne les détails.",
    },
  },
  closing: {
    title: "Commence par ton CV.",
    otto: "Otto en train de lire un CV",
    note: "Gratuit, sans carte. L'analyse du CV fonctionne sans compte.",
  },
} satisfies Translation<Messages["students"]>;
