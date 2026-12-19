import type { Messages } from "..";
import type { Translation } from "../../types";

// The job match page around the tool, in French; the post's cue words stay English because the check reads English posts.
export default {
  meta: {
    title: "Compare ton CV à une offre d'emploi, gratuitement",
    description:
      "Colle ton CV et une offre d'emploi ou son lien : vois quelles compétences et quels outils l'offre cite, lesquels ton CV montre et lesquels manquent. Gratuit, sans connexion.",
  },
  toolName: "Test de compatibilité {brand}",
  eyebrow: "Gratuit, sans connexion",
  title: "Ton CV correspond-il",
  titleEm: "à cette offre ?",
  intro:
    "Vois quelles compétences l'offre cite, où ton CV montre chacune d'elles et ce qui manque, avec un score sur 100 qui montre chaque point.",
  faqTitle: "Ce que fait le test",
  faq: {
    looksFor: {
      question: "Que cherche le test ?",
      answer:
        "Les compétences, outils, certifications et langues que cite l'offre, parmi les quelque {known} qu'Otto connaît, comme Python, Figma, Salesforce, BLS ou l'espagnol courant. Il cherche chacun d'eux dans ton CV et te montre la ligne où il se trouve.",
    },
    mustHaves: {
      question: "Comment distingue-t-il l'indispensable du simple atout ?",
      answer:
        "Grâce aux titres et aux mots de l'offre elle-même. Une compétence sous « Requirements » ou « What you'll need », ou à côté de « required » ou « must », est indispensable. Une compétence sous « Nice to have », ou à côté de « a plus » ou « preferred », est un atout. Quand l'offre ne le dit pas, Otto ne devine pas.",
    },
    score: {
      question: "Comment le score est-il calculé ?",
      answer:
        "À partir de vérifications que tu peux voir. Les compétences indispensables trouvées valent 40 points, les compétences trouvées dans une ligne sur ton travail 15, les atouts 10, l'intitulé du poste 10, les années et le diplôme 10, un fichier lisible par les logiciels de recrutement 10, et le lieu ou le mode de travail 5. Une partie ne compte que si Otto peut la juger : sans fichier à vérifier, ou avec une offre qui ne cite aucun lieu, cette partie est laissée de côté et le reste est ramené à 100. Sous le score, chaque changement qui le ferait monter montre les points qu'il ajoute.",
    },
    meaning: {
      question: "Qu'est-ce qu'il ne vérifie pas ?",
      answer:
        "Le sens. Il compare les mots de l'offre, donc « j'ai dirigé une équipe de cinq personnes » ne comptera pas comme « leadership ». Il ne lit les années et les diplômes que si l'offre les demande clairement, comme « 5 ans et plus » ou « licence », et il ne peut pas juger la qualité de ton travail. Les vrais recruteurs lisent tout cela.",
    },
    listed: {
      question: "Que veut dire « Listée, pas démontrée » ?",
      answer:
        "La compétence figure dans une liste, comme ta section compétences ou ton titre, mais aucune ligne sur ton travail ne dit où tu l'as utilisée. C'est ce que cherchent les recruteurs : « J'ai reconstruit le service de facturation en Go » en dit plus que « Go » dans une liste.",
    },
    stored: {
      question: "Mon CV est-il conservé ?",
      answer:
        "Non. Le texte collé est vérifié dans ton navigateur et n'en sort jamais. Un fichier importé est envoyé à notre serveur pour que son texte soit lu, comme le lit un logiciel de recrutement, puis il est supprimé. Le lien d'une offre est aussi envoyé à notre serveur, qui ouvre l'offre et renvoie son texte. Tu n'as pas besoin de compte.",
    },
    tailoring: {
      question: "Quelle différence avec l'adaptation ?",
      answer:
        "Ce test montre ce qui est déjà là. L'adaptation va plus loin : Otto lit l'offre pour en saisir le sens, place en premier tes meilleures lignes pour ce poste, écrit un résumé de profil sur mesure et t'aide à ajouter des lignes pour ce qui manque, à partir des faits que tu lui donnes, dans une copie adaptée. Vois <link>ce qu'inclut chaque forfait</link>.",
    },
  },
  closing: {
    otto: "Otto la loutre, en train de lire un CV",
    title: "Vois ta compatibilité sur n'importe quelle offre.",
    cta: "Ajouter Otto à Chrome",
    note: "L'extension montre ton niveau de compatibilité sur n'importe quelle offre et remplit la candidature.",
  },
} satisfies Translation<Messages["jobMatch"]>;
