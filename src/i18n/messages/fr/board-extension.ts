import type { Messages } from "..";
import type { Translation } from "../../types";

// The Chrome extension's page, in French.
export default {
  h1: "Postule sur le site de l'entreprise. Otto remplit le formulaire.",
  lede: "Otto pour Chrome compare chaque offre à ton CV, là où tu la lis. Avec Pro, il remplit la candidature et joint ton CV. Tu vérifies chaque réponse et tu envoies toi-même.",
  add: "Ajouter à Chrome, gratuit",
  seeHow: "Voir comment ça marche",
  needs: "Il faut un compte Otto Sensei gratuit. En 9 langues.",
  again: "Revoir",
  how: "Comment se passe la candidature",
  steps: {
    open: {
      title: "Ouvre une offre d'emploi",
      text: "Sur un site d'emploi ou la page carrières d'une entreprise. Le badge d'Otto montre ta compatibilité, sans aucun clic.",
    },
    fill: {
      title: "Clique sur « Remplir avec Otto »",
      text: "Il remplit le formulaire à partir de ton CV et de tes réponses enregistrées, et joint le CV adapté à cette offre.",
    },
    check: {
      title: "Vérifie et envoie",
      text: "Chaque réponse reste modifiable. Otto n'envoie jamais une candidature à ta place.",
    },
  },
  does: "Ce que fait l'extension",
  free: "Gratuit",
  pro: "Pro",
  features: {
    match: {
      title: "Ta compatibilité sur chaque offre",
      text: "Le nombre de compétences de l'offre que ton CV montre, par exemple « 7 compétences sur 9 », et celles qui manquent.",
    },
    rights: {
      title: "As-tu le droit d'y travailler ?",
      text: "Une ligne claire sur le droit de travailler, comme « Autorisation de travail aux États-Unis requise », avant d'y passer du temps.",
    },
    save: {
      title: "Enregistrer l'offre",
      text: "Un clic l'ajoute à ton tableau Otto avec une copie de l'annonce, car les annonces disparaissent.",
    },
    fill: {
      title: "Remplir avec Otto",
      text: "Remplit les formulaires à partir de ton CV et de tes réponses enregistrées, et joint ton CV.",
    },
    draft: {
      title: "Rédiger avec Otto",
      text: "Rédige une première réponse à chaque question ouverte à partir de ton CV. Tu la modifies avant d'envoyer.",
    },
    private: {
      title: "Privé par défaut",
      text: "La comparaison se fait sur ton ordinateur. Vérifier une offre n'envoie rien nulle part ; seuls Enregistrer et Remplir communiquent avec ton compte.",
    },
  },
  end: {
    title: "Trouve l'offre ici. Postule là-bas, plus vite.",
    text: "Parcours toutes les offres ouvertes sur Otto, puis laisse l'extension s'occuper du formulaire sur le site de l'entreprise.",
  },
  browse: "Voir les offres",
} satisfies Translation<Messages["boardExtension"]>;
