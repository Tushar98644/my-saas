import type { Messages } from "..";
import type { Translation } from "../../types";

// The buyer questions llms-full.txt answers for the home page, in French.
export default {
  faq: {
    items: {
      matches: {
        question: "Otto trouve-t-il des offres qui correspondent à mon CV ?",
        answer:
          "Oui. Chaque jour, Otto lit les offres ouvertes sur les pages carrières des entreprises et les flux d'offres publics, et les compare à votre CV. Elles arrivent une par une, comme des cartes : glissez à droite pour garder une offre, à gauche pour passer, et Otto vous demande pourquoi pour apprendre ce que vous ne voulez pas. Free affiche vos {matches} offres les plus proches par jour ; {pro} les affiche toutes.",
      },
      apply: {
        question: "Otto postule-t-il à ma place ?",
        answer:
          "Non, et c'est voulu. Avec {pro}, Otto remplit la candidature à partir de votre CV sur le formulaire de l'offre et rédige des réponses à ses questions. Vous vérifiez tout et cliquez vous-même sur Envoyer : rien ne part sans que vous l'ayez lu.",
      },
      free: {
        question: "Le téléchargement est-il vraiment gratuit ?",
        answer:
          "Oui. La modification, les vérifications de la vue recruteur et les téléchargements PDF sont gratuits, sans mur payant à la dernière étape, et Free inclut {fixes} corrections de ligne et {tailors} versions adaptées par mois avec Otto. Pro ajoute tous les liens pour postuler, le reste de l'aide IA d'Otto, plus de formats, plus de CV et les téléchargements Word.",
      },
      ats: {
        question: "Qu'est-ce qu'un ATS ?",
        answer:
          "Un système de suivi des candidatures (applicant tracking system) : le logiciel que la plupart des employeurs utilisent pour recevoir et trier les candidatures. Il lit le texte de ton fichier, et les mises en page trop élaborées peuvent le brouiller. Otto te montre exactement ce qu'il lit.",
      },
      invent: {
        question: "Otto va-t-il inventer des choses sur mon CV ?",
        answer:
          "Non. Otto te demande des faits, comme des chiffres et des résultats, et n'utilise que ce que tu lui dis. Tu relis chaque modification avant qu'elle n'arrive sur ton CV.",
      },
      talk: {
        question: "Je peux parler au lieu de taper ?",
        answer:
          "Oui. Les champs où tu écris pour Otto ont un micro, y compris les questions d'Otto quand il corrige une ligne. Appuie dessus et parle, puis appuie à nouveau quand tu as fini. Ça marche dans tous les navigateurs récents. Dans certains, comme Brave et Firefox, il faut te connecter à ton compte. Otto ne garde que le texte.",
      },
      account: {
        question: "Ai-je besoin d'un compte ?",
        answer:
          "Pas pour vérifier, modifier ou télécharger. Les sauvegardes, les {fixes} corrections de ligne et les {tailors} versions adaptées d'Otto par mois demandent un compte gratuit : connecte-toi avec Google ou avec un code à 6 chiffres reçu par e-mail, sans mot de passe. Le reste de l'aide IA d'Otto et la liste complète des offres compatibles (Free affiche tes {matches} plus proches) sont inclus avec {pro}. {trialHeadline} : {trialSentence}",
      },
      data: {
        question: "Où sont stockées mes données ?",
        answer:
          "Tes CV sont enregistrés dans ton navigateur. Si tu te connectes, on en garde aussi une sauvegarde pour que tu puisses les ouvrir sur n'importe quel appareil. On lit les fichiers importés pour en extraire le texte, puis on s'en débarrasse. Tous les détails sont dans notre <link>politique de confidentialité</link>.",
      },
      cancel: {
        question: "Puis-je annuler à tout moment ?",
        answer:
          "Oui. Annule ton forfait depuis la page de ton compte quand tu veux. Tu le gardes jusqu'à la fin de la période payée, et on ne te prélève plus rien.",
      },
      anyJob: {
        question: "Ça marche pour tous les métiers ?",
        answer:
          "Oui, du premier emploi aux postes seniors, dans tous les domaines. L'adaptation fonctionne avec n'importe quelle offre d'emploi que tu colles. Otto lit le mieux les CV rédigés en anglais. Les <link>exemples de CV</link> couvrent {count} métiers, des jeunes diplômés à la vente.",
      },
    },
  },
} satisfies Translation<Messages["home"]>;
