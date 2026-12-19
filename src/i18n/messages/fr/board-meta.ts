import type { Messages } from "..";
import type { Translation } from "../../types";

// What search engines show for the board's pages, in French.
export default {
  jobs: {
    title: "Trouve des offres qui correspondent à ton CV",
    description:
      "Cherche des offres par poste, lieu et salaire, et vois lesquelles correspondent à ton CV. Otto l'adapte et remplit la candidature. Gratuit pour commencer.",
  },
  companies: {
    title: "Les entreprises qui recrutent et leurs salaires",
    description:
      "Vois quelles entreprises recrutent, pour quel type de travail, où et à quel salaire. Ouvre une entreprise pour voir toutes ses offres.",
  },
  company: {
    title: "Offres de l'entreprise",
  },
  map: {
    title: "Carte des offres d'emploi par ville",
    description:
      "Tourne le globe et vois combien d'offres sont ouvertes dans chaque ville, qui y recrute et les salaires habituels. Filtre par poste ou télétravail.",
  },
  city: {
    title: "Offres à {city} : qui recrute maintenant",
    description:
      "Offres ouvertes à {city} : les entreprises qui recrutent, leurs salaires, les plus récentes d'abord. Filtre par domaine, niveau ou télétravail.",
  },
  salaries: {
    title: "Salaires : ce que paient les offres ouvertes",
    description:
      "Vois ce que paie un emploi par poste et par lieu, d'après les salaires que les entreprises publient dans leurs offres ouvertes, avec chaque niveau.",
  },
  pricing: {
    title: "Tarifs : gratuit pour chercher, Pro pour postuler",
    description:
      "Lis toutes les offres gratuitement. Pro ouvre les liens pour postuler, adapte ton CV à chaque offre et remplit les formulaires. Deux semaines, un mois ou trois.",
  },
  extension: {
    title: "Extension Chrome qui remplit les candidatures",
    description:
      "Otto pour Chrome remplit les formulaires de candidature à partir de ton CV, sur le site de l'entreprise. Tu vérifies chaque réponse et tu envoies.",
  },
} satisfies Translation<Messages["boardMeta"]>;
