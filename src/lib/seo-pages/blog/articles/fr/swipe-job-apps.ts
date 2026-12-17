import { FREE_JOB_MATCHES } from "@/config/plans";
import { planPrice } from "@/lib/billing/prices";
import { ROUTES } from "@/components/site/routes";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { blogPath } from "../../../paths";

// Each app's own page, read 2026-12-17. Prices change; the article says when they were read.
const SORCE_APP = "https://apps.apple.com/us/app/sorce-ai-job-search/id6504584959";
const SORCE_YC = "https://www.ycombinator.com/companies/sorce";
const IRIS_SITE = "https://irisjobs.live";
const IRIS_APP = "https://apps.apple.com/app/id6761863089";
const JOBSWIPE_APP = "https://apps.apple.com/us/app/-/id949875493";

const PRO = planPrice("pro", "month");

const article: BlogArticle = {
  slug: "swipe-job-apps",
  title: "Tinder de l'emploi : 4 applis à swiper comparées",
  crumb: "Applis d'emploi à swiper",
  description:
    "Tinder de l'emploi : Sorce, Iris, JobSwipe et Otto Sensei comparés. Lesquelles postulent pour toi, lesquelles gardent l'offre, et leur prix en 2026.",
  topic: "Recherche d'emploi",
  published: "2026-12-17",
  updated: "2026-12-17",
  author: BLOG_AUTHOR,
  lead: "Oui, il existe des applis d'emploi qui marchent comme Tinder : tu vois une offre à la fois et tu swipes à droite ou à gauche. La grande différence entre elles, c'est ce que fait le swipe à droite. Dans Sorce et Iris, il envoie une candidature pour toi. Dans JobSwipe et Otto Sensei, il enregistre l'offre, et c'est toi qui postules. Voici comment les quatre se comparent, avec les prix affichés le 17 décembre 2026.",
  top: {
    kind: "checklist",
    title: "Choisis-en une en 30 secondes",
    intro: "Réponds à ces questions, puis va directement à l'appli qui te correspond.",
    items: [
      "Tu veux qu'une appli envoie les candidatures pour toi ? Regarde Sorce (iPhone) ou Iris (iPhone, Android, web).",
      "Tu veux une sélection gratuite et postuler toi-même ? JobSwipe (iPhone).",
      "Tu veux des offres adaptées à ton CV chaque jour, enregistrées d'un swipe, et postuler toi-même ? Otto Sensei (n'importe quel navigateur).",
      "Pas sûr ? Commence par une appli qui enregistre, pas par une qui envoie, pour que rien ne parte sans que tu l'aies lu.",
    ],
  },
  sections: [
    {
      id: "compared",
      title: "Les quatre applis côte à côte",
      blocks: [
        {
          type: "table",
          caption:
            "Ce que fait le swipe à droite dans chaque appli, d'après la page de chacune (lue le 17 décembre 2026 ; prix en dollars américains)",
          head: ["Appli", "Où", "Swipe à droite", "Prix"],
          rows: [
            [
              `[Sorce](${SORCE_APP})`,
              "iPhone",
              "Son IA postule sur le site de l'entreprise",
              "Téléchargement gratuit ; pass intégrés, par exemple $14.99 la semaine ou $39.99 le mois",
            ],
            [
              `[Iris](${IRIS_SITE})`,
              "iPhone, Android, web",
              "Son IA remplit et envoie la candidature",
              "Démarre gratuitement ; une formule d'essai à $9.99 couvre 30 candidatures tous les 14 jours",
            ],
            [
              `[JobSwipe](${JOBSWIPE_APP})`,
              "iPhone",
              "Ajoute l'offre à ta sélection",
              "Gratuit, sans achats intégrés",
            ],
            [
              `[Otto Sensei](${ROUTES.home})`,
              "Navigateur web, plus une extension Chrome",
              "Enregistre l'offre ; tu postules toi-même",
              `Gratuit : ${FREE_JOB_MATCHES} offres adaptées par jour. Pro : ${PRO} par mois`,
            ],
          ],
        },
        {
          type: "p",
          text: "Les prix des applis changent souvent, et l'App Store liste chaque achat intégré sans toujours dire à quelle formule il correspond. Vérifie le prix dans l'appli avant de payer.",
        },
      ],
    },
    {
      id: "apply-or-save",
      title: "Swiper pour postuler, ou swiper pour enregistrer ?",
      blocks: [
        {
          type: "p",
          text: "C'est le choix qui compte. Une appli qui postule au swipe transforme un geste en candidature envoyée. C'est rapide, et c'est la promesse principale de Sorce et d'Iris. Le prix à payer, c'est le contrôle : tu ne vois ni le formulaire, ni les questions de présélection, ni les réponses avant qu'elles partent.",
        },
        {
          type: "p",
          text:
            "Une appli qui enregistre au swipe ne fait qu'une liste. Tu ouvres toujours chaque offre et tu postules, mais c'est toi qui choisis ce qui va dans le formulaire. Ça compte surtout pour les formulaires avec des questions éliminatoires, comme l'autorisation de travail, les années d'expérience ou un permis obligatoire. Une seule mauvaise réponse peut mettre fin à la candidature avant qu'une personne la lise ([comment marchent les questions éliminatoires](" +
            blogPath("instant-rejection-knockout-questions") +
            ")).",
        },
        {
          type: "ul",
          items: [
            "**Choisis swiper pour postuler** si tu postules à beaucoup de postes similaires, que tes réponses changent rarement et que la vitesse compte plus que chaque candidature.",
            "**Choisis swiper pour enregistrer** si tu postules à moins de postes mais mieux ciblés, que les formulaires posent des questions différentes ou que tu veux adapter ton CV à chacun.",
          ],
        },
      ],
    },
    {
      id: "sorce",
      title: "Sorce : swipe à droite et une IA postule",
      blocks: [
        {
          type: "p",
          text: `Sorce est une appli iPhone d'une entreprise passée par Y Combinator. Sa page YC indique que, quand tu swipes à droite, son agent IA postule en ton nom sur le site de l'entreprise ([Y Combinator](${SORCE_YC})). L'appli est gratuite à télécharger. L'App Store liste des achats intégrés, dont un pass d'une semaine à $14.99, un pass d'un mois à $39.99 et des packs de crédits ([App Store](${SORCE_APP})).`,
        },
        {
          type: "p",
          text: "Elle convient à ceux qui veulent du volume et acceptent qu'un logiciel remplisse les formulaires à leur place. Si tu es sur Android ou que tu veux utiliser un ordinateur portable, ce n'est pas une option aujourd'hui.",
        },
      ],
    },
    {
      id: "iris",
      title: "Iris : la même idée sur plus d'appareils",
      blocks: [
        {
          type: "p",
          text: `Iris se présente comme « le Tinder de l'emploi avec une IA qui postule ». Un swipe à droite, et son IA remplit et envoie la candidature. Elle fonctionne sur iPhone, Android et le web, démarre gratuitement sans carte bancaire et affiche une formule d'essai à $9.99 avec 30 candidatures tous les 14 jours ([Iris](${IRIS_SITE})). L'App Store montre aussi des formules mensuelles et trimestrielles plus chères, jusqu'à $59.99 par mois ([App Store](${IRIS_APP})).`,
        },
      ],
    },
    {
      id: "jobswipe",
      title: "JobSwipe : une sélection gratuite",
      blocks: [
        {
          type: "p",
          text: `JobSwipe est la plus simple des quatre : swipe à droite pour ajouter une offre à ta sélection, à gauche pour la supprimer. Elle couvre les emplois à temps partiel, à temps plein, étudiants, jeunes diplômés, en télétravail et débutants, et l'App Store l'affiche comme gratuite, sans achats intégrés ([App Store](${JOBSWIPE_APP})). Elle ne postule pas pour toi : tu passes toujours par la page de chaque offre.`,
        },
      ],
    },
    {
      id: "otto-sensei",
      title: "Otto Sensei : swipe des offres adaptées à ton CV",
      blocks: [
        {
          type: "p",
          text: "Otto Sensei, c'est nous : lis cette partie en le sachant. Chaque jour, Otto lit les offres ouvertes sur les pages carrières des entreprises et les flux d'offres publics, et les compare à ton CV. Dans la page Emplois, elles arrivent comme un paquet de cartes, une à la fois :",
        },
        {
          type: "ul",
          items: [
            "**Swipe à droite** pour enregistrer une offre. Chaque carte te demande aussi ce qui te plaît dans l'offre : le poste, l'entreprise, le lieu ou les compétences que tu partages avec elle.",
            "**Swipe à gauche** pour passer. Otto te demande pourquoi (le poste, le niveau, le lieu, les compétences ou autre chose). Après trois refus pour le même niveau, le même lieu ou le même type de poste en 60 jours, Otto retire ces offres de tes résultats. Il ne retire jamais ton propre niveau ni le poste que tu as demandé.",
            "**Tu postules toi-même.** Otto n'appuie jamais sur Envoyer. Avec Pro, l'extension Chrome remplit la candidature à partir de ton CV sur le formulaire de l'offre, et tu vérifies puis tu envoies.",
          ],
        },
        {
          type: "p",
          text: `Ça marche dans un navigateur, donc rien à installer pour essayer. La version gratuite affiche ${FREE_JOB_MATCHES} offres adaptées par jour. Pro coûte ${PRO} par mois et affiche toutes les offres, avec des filtres, un CV adapté à chaque offre et le remplissage des formulaires par l'extension ([tarifs](${ROUTES.pricing})).`,
        },
        { type: "tool", tool: "jobMatch" },
      ],
    },
    {
      id: "tips",
      title: "Tirer le meilleur de n'importe quelle appli à swiper",
      blocks: [
        {
          type: "ol",
          items: [
            "**Mets ton CV à jour avant de commencer.** Toutes ces applis trouvent des offres ou postulent à partir de lui : un vieux CV donne de moins bonnes offres et de moins bonnes candidatures.",
            "**Swipe pendant une courte session par jour.** Dix swipes réfléchis valent mieux que cent rapides, parce que chaque swipe à droite est soit une candidature, soit une offre à relancer.",
            "**Quand l'appli te le demande, refuse avec une raison.** C'est comme ça que le paquet apprend ce que tu ne veux pas.",
            "**Ouvre les offres enregistrées le jour même.** Les offres ferment sans prévenir, et une offre enregistrée que tu n'ouvres jamais est une offre à laquelle tu n'as jamais postulé.",
            "**Note ce que tu as envoyé.** L'entreprise, le poste, la date et la version du CV, pour qu'un appel de recruteur ne te prenne pas au dépourvu.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Existe-t-il un Tinder de l'emploi ?",
      answer:
        "Oui. Sorce, Iris, JobSwipe et Otto Sensei montrent une offre à la fois et te laissent swiper à droite ou à gauche. Sorce et Iris postulent pour toi au swipe à droite ; JobSwipe et Otto Sensei enregistrent l'offre et tu postules toi-même.",
    },
    {
      question: "Quelle appli d'emploi à swiper est gratuite ?",
      answer: `JobSwipe est affichée comme gratuite, sans achats intégrés. Otto Sensei est gratuit pour ${FREE_JOB_MATCHES} offres adaptées par jour. Sorce et Iris se téléchargent gratuitement, mais postuler en volume demande un pass ou une formule payante.`,
    },
    {
      question: "Est-ce sûr de laisser une appli postuler à ma place ?",
      answer:
        "C'est un compromis : tu gagnes du temps, mais tu ne vois pas les réponses envoyées. Les questions de présélection sur l'autorisation de travail, l'expérience ou les permis peuvent t'écarter en quelques secondes : vérifie comment l'appli y répond avant de la laisser postuler.",
    },
    {
      question: "Les applis d'emploi à swiper marchent-elles sur Android ?",
      answer:
        "Iris est disponible sur iPhone, Android et le web. Otto Sensei fonctionne dans n'importe quel navigateur. Sorce et JobSwipe sont listées sur l'App Store d'Apple.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: ["how-to-get-past-ats", "instant-rejection-knockout-questions", "why-am-i-not-getting-interviews"],
};

export default article;
