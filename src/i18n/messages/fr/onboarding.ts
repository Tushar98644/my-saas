import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  tip: {
    position: "{position} sur {total}",
    skip: "Passer les conseils",
    back: "Retour",
    next: "Suivant",
    done: "Compris",
  },
  studio: {
    "read-text": {
      title: "Ce que lit le logiciel de recrutement",
      body: "Voici ton fichier tel que le lit le logiciel de recrutement. Ce qui manque ici manque aussi aux recruteurs.",
    },
    "fix-with-otto": {
      title: "Corrige une ligne avec Otto",
      body: "Les étiquettes signalent les lignes à retravailler. Je demande les faits, puis je réécris. Je n’invente jamais de chiffres.",
    },
    tailor: {
      title: "Adapte à une offre",
      body: "Colle le lien d’une offre. Je te montre ce qu’elle demande et t’aide à ajouter ce que tu as vraiment.",
    },
    download: {
      title: "Télécharge, gratuitement",
      body: "Ton PDF est gratuit, toujours. Ensuite, je le vérifie à nouveau pour te montrer ce qui a changé.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
