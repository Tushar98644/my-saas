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
  dashboard: {
    setup: {
      title: "À faire ensuite",
      none: "Quoi faire ensuite, le plus important d’abord. Chaque ligne disparaît une fois faite.",
      steps: {
        one: "CV, poste et lieu, l'extension, puis tes offres compatibles. Ton étape se coche toute seule.",
        other:
          "CV, poste et lieu, l'extension, puis tes offres compatibles. Tes {count} étapes se cochent toutes seules.",
      },
    },
    matches: {
      title: "Tes nouvelles offres compatibles",
      body: "Des offres qui correspondent à ton CV, les meilleures d'abord. Otto en cherche de nouvelles chaque jour.",
    },
    extension: {
      title: "L'extension Chrome",
      body: "Elle montre ta compatibilité sur n'importe quelle offre. Puis Remplir avec Otto remplit la candidature.",
    },
    jobs: {
      title: "Des offres pour toi",
      body: "Des offres ouvertes issues des sites carrières, triées selon leur proximité avec ton CV.",
    },
    applications: {
      title: "Candidatures",
      body: "Ton tableau se remplit tout seul depuis Offres et l'extension. Fais avancer chaque offre au fil des réponses.",
    },
    ask: {
      title: "Demande à Otto",
      body: "Ton assistant personnel. Demande à Otto ce que tu veux sur les emplois, ton CV ou tes candidatures.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
