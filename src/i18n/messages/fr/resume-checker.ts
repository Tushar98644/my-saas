import type { Messages } from "..";
import type { Translation } from "../../types";

// The free resume checker page and its tool, in French (tu); each check's own words are in file-checks.ts.
export default {
  meta: {
    title: "Vérificateur de CV gratuit : ce que voit le logiciel",
    description:
      "Envoie ton CV en PDF ou Word : vois le texte que lit le logiciel de recrutement et les vérifications réussies ou ratées. Sans compte ni e-mail.",
  },
  toolName: "Vérificateur de CV {brand}",
  eyebrow: "Gratuit. Sans compte ni e-mail",
  title: "Vérificateur de CV gratuit :",
  titleEm: "vois comment le logiciel de recrutement lit ton fichier",
  intro:
    "Envoie ton CV en PDF ou en Word. Le vérificateur en extrait le texte comme le font la plupart des logiciels de recrutement et fait {count} vérifications sur le fichier. Chacune est réussie, peut mieux faire ou est à corriger. Pas de note unique.",
  tool: {
    label: "Choisis le fichier de ton CV à vérifier",
    drop: "Dépose ton CV ici ou clique pour le choisir",
    formats: "PDF ou Word (.docx), jusqu'à {size} et {pages} pages",
    reading: "Vérification de {name}…",
    kept: "Ton fichier est envoyé à notre serveur pour en lire le texte, vérifié avec des règles fixes, sans IA, puis supprimé. Nous ne le conservons pas.",
    failed:
      "Un problème est survenu pendant la vérification de ce fichier. Réessaie dans une minute.",
    limited: "Tu as utilisé les vérifications gratuites du jour",
    report: {
      title: "Ce que le logiciel de recrutement voit dans {name}",
      again: "Vérifier un autre fichier",
    },
    builder: {
      title: "Corrige ce que le vérificateur a trouvé",
      body: "Le studio gratuit lit ce fichier et affiche ces vérifications à côté de ton CV. Corrige les lignes à la main ou avec Otto ({fixes} corrections de ligne gratuites par mois), puis télécharge un PDF propre. Il te montre aussi des offres ouvertes qui correspondent à ce CV, sans compte.",
      cta: "Corriger dans le studio",
      failed: "Le studio ne s'est pas ouvert. Vérifie ta connexion, puis réessaie.",
    },
  },
  checks: {
    title: "Ce que le vérificateur regarde",
    intro:
      "{count} vérifications sur le fichier lui-même, les mêmes que le studio fait à chaque envoi. Chacune dit ce qu'elle a trouvé et comment corriger.",
  },
  faqTitle: "Questions sur le vérificateur",
  faq: {
    looksAt: {
      question: "Que regarde le vérificateur ?",
      answer:
        "Le fichier lui-même : si le logiciel de recrutement peut en extraire le texte, s'il trouve ton e-mail et ton numéro de téléphone dans le texte principal, pas seulement dans l'en-tête ou le pied de page, s'il trouve des titres de section clairs et si des colonnes, tableaux, zones de texte, images ou caractères d'icônes gênent la lecture. Il regarde aussi le format des dates, la longueur et les puces.",
    },
    noScore: {
      question: "Pourquoi n'y a-t-il pas de note ?",
      answer:
        "Un seul chiffre prétendrait en savoir plus qu'une vérification de fichier. Chaque logiciel de recrutement lit et classe les CV à sa façon, alors le vérificateur te montre chaque vérification et le texte extrait, et te laisse juger. Pour un score de compatibilité sur 100 face à une offre, avec chaque point expliqué, utilise le test de compatibilité gratuit.",
    },
    readText: {
      question: "Qu'est-ce que « Ce que lit le logiciel » ?",
      answer:
        "Le texte que le vérificateur a extrait de ton fichier, ligne par ligne, dans l'ordre où il l'a lu. La plupart des logiciels de recrutement extraient le texte à peu près de la même façon, même si les vrais systèmes varient un peu. S'il manque quelque chose ou si l'ordre est faux, ça vaut la peine de corriger.",
    },
    stored: {
      question: "Mon fichier est-il conservé ?",
      answer:
        "Non. Ton fichier est envoyé à notre serveur pour en lire le texte, vérifié avec des règles fixes, sans IA, puis supprimé. Nous notons seulement des détails comme sa taille et son nombre de pages, pour faire tourner le service. Pas besoin de compte ni d'e-mail.",
    },
    free: {
      question: "C'est vraiment gratuit ?",
      answer:
        "Oui. Pas de compte, pas d'e-mail, pas de carte. Pour que ça reste gratuit pour tout le monde, un appareil peut vérifier jusqu'à {checks} fichiers par jour.",
    },
    files: {
      question: "Quels fichiers peut-il lire ?",
      answer:
        "Les fichiers PDF et Word (.docx) jusqu'à {size} et {pages} pages. Un PDF scanné ou une photo de CV n'a pas de texte que le logiciel de recrutement puisse lire, et le vérificateur te le dit.",
    },
    jobMatch: {
      question: "Compare-t-il mon CV à une offre d'emploi ?",
      answer:
        "Non, il vérifie le fichier. Pour voir quelles compétences une offre cite et lesquelles ton CV montre, utilise le <link>test de compatibilité</link> gratuit.",
    },
    next: {
      question: "Que se passe-t-il après la vérification ?",
      answer:
        "Rien, sauf si tu le veux. « Corriger dans le studio » ouvre le studio gratuit avec ton fichier, où tu peux corriger les lignes à la main ou avec Otto et télécharger un PDF propre. Otto trouve aussi chaque jour des offres qui correspondent à ton CV. Vois <link>ce que Pro inclut</link>.",
    },
  },
  closing: {
    otto: "Otto la loutre, en train de lire un CV",
    title: "Ton CV est prêt ? Trouve des offres qui lui correspondent.",
    cta: "Voir les offres qui correspondent à ton CV",
    note: "Otto trouve chaque jour des offres qui correspondent à ton CV.",
  },
} satisfies Translation<Messages["resumeChecker"]>;
