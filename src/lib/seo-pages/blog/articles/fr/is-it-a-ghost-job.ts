import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";
const FTC_JOB_SCAMS = "https://consumer.ftc.gov/articles/job-scams";
const CYBERMALVEILLANCE = "https://www.cybermalveillance.gouv.fr";
const ONTARIO_GUIDE =
  "https://www.ontario.ca/document/your-guide-employment-standards-act-0/requirements-related-publicly-advertised-job";
const LITTLER_ONTARIO =
  "https://www.littler.com/news-analysis/asap/canada-new-ontario-job-posting-requirements-force-january-1-2026";

const article: BlogArticle = {
  slug: "is-it-a-ghost-job",
  title: "Offre fantôme : comment savoir si l'entreprise recrute",
  crumb: "Offre fantôme ?",
  description:
    "Comment repérer une offre d'emploi fantôme : six vérifications à faire avant de postuler, de la page carrières de l'entreprise à ses embauches récentes.",
  topic: "Recherche d'emploi",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Une offre fantôme est une annonce pour un poste que l'entreprise ne cherche pas vraiment à pourvoir, ou pas dans l'immédiat. Impossible de le prouver de l'extérieur, mais six vérifications rapides te disent si une offre mérite ton meilleur effort ou une candidature en deux minutes.",
  top: {
    kind: "checklist",
    title: "Six signes que l'offre est réelle",
    intro:
      "Plus une offre coche de cases, plus il est probable que quelqu'un recrute pour ce poste en ce moment. Une offre qui en rate la plupart mérite moins de ton temps, pas zéro.",
    items: [
      "La même offre figure sur la page carrières de l'entreprise.",
      "Elle a été publiée récemment, et pas republiée encore et encore depuis des mois.",
      "L'entreprise a publié d'autres offres ces dernières semaines.",
      "L'offre nomme une équipe, un manager, un lieu ou un vrai projet, pas seulement des missions génériques.",
      "Elle demande à peu près les mêmes années et compétences que des offres similaires.",
      "Il y a un recruteur ou un manager nommé à qui poser la question.",
    ],
  },
  sections: [
    {
      id: "ghost-job-vs-scam",
      title: "Offre fantôme ou arnaque ? Deux risques différents",
      blocks: [
        {
          type: "p",
          text: `Indeed décrit les offres fantômes comme des annonces en ligne pour des postes qui n'existent pas, y compris des postes que l'employeur ne prévoit pas de pourvoir à court terme ([Indeed](${INDEED_GHOST_JOBS}), en anglais). Une offre fantôme te fait perdre ton temps. Une arnaque est pire : elle est conçue pour te prendre de l'argent ou des données personnelles.`,
        },
        {
          type: "table",
          caption: "Ce qui les distingue",
          head: ["", "Offre fantôme", "Arnaque à l'emploi"],
          rows: [
            ["Qui la publie", "Une vraie entreprise", "Quelqu'un qui fait semblant de recruter"],
            [
              "Ce que tu perds",
              "Du temps et de l'espoir",
              "De l'argent, ton identité ou tes coordonnées bancaires",
            ],
            [
              "Signes typiques",
              "Ancienne, republiée, vague, personne ne répond",
              "Payer pour commencer, entretiens uniquement par messagerie, chèques à encaisser, pièce d'identité demandée très tôt",
            ],
            ["Que faire", "Postuler vite fait ou passer", "Ne pas répondre ; la signaler"],
          ],
        },
        {
          type: "p",
          text: `Si un message ou une offre te semble louche, colle-le dans le [détecteur d'offres frauduleuses](${SEO_PATHS.scamCheck}) gratuit pour voir les signaux d'alerte avant de répondre. En France, [Cybermalveillance.gouv.fr](${CYBERMALVEILLANCE}) aide les victimes d'arnaques en ligne ; aux États-Unis, la Federal Trade Commission tient un guide sur les [arnaques à l'emploi](${FTC_JOB_SCAMS}) (en anglais).`,
        },
        {
          type: "p",
          text: "Toute offre silencieuse n'est pas pour autant une offre fantôme. Indeed cite des raisons ordinaires de ne pas avoir de réponse : trop de candidats, des calendriers qui glissent, des budgets reportés et des projets qui changent. Certains employeurs gardent aussi des offres permanentes ouvertes exprès, pour recruter toute l'année.",
        },
      ],
    },
    {
      id: "check-the-careers-page",
      title: "Vérification 1 : l'offre est-elle sur la page carrières de l'entreprise ?",
      blocks: [
        {
          type: "p",
          text: "Les sites d'emploi se copient les offres entre eux, et les copies peuvent traîner après la clôture du poste. Va sur le site de l'entreprise, trouve la rubrique Carrières ou Recrutement, et cherche l'intitulé. S'il y est, l'entreprise l'affiche au moins encore. S'il n'est que sur un site d'emploi, postule sur la page de l'entreprise si tu y trouves le poste, sinon méfie-toi de la copie.",
        },
        {
          type: "p",
          text: "Les offres d'Otto viennent des sites carrières des employeurs eux-mêmes (leurs pages Greenhouse, Lever, Ashby ou Workday, par exemple) : une offre trouvée via Otto renvoie donc à l'annonce de l'entreprise.",
        },
      ],
    },
    {
      id: "check-the-date",
      title: "Vérification 2 : de quand date l'offre, et a-t-elle été republiée ?",
      blocks: [
        {
          type: "p",
          text: "Cherche une date de publication sur la page de l'entreprise, pas seulement le « publiée il y a 2 jours » du site d'emploi, qui peut compter à partir du moment où le site l'a copiée. Une offre ouverte depuis des mois, ou qui réapparaît avec une nouvelle date toutes les quelques semaines, est soit difficile à pourvoir, soit pas pourvue du tout. Les deux sont bons à savoir avant de passer une soirée sur une candidature sur mesure.",
        },
      ],
    },
    {
      id: "check-recent-hiring",
      title: "Vérification 3 : l'entreprise recrute-t-elle en ce moment ?",
      blocks: [
        {
          type: "p",
          text: "Une entreprise qui a gelé ses recrutements peut garder d'anciennes offres en ligne. Une entreprise qui a publié plusieurs nouveaux postes ce mois-ci a plus de chances de les pourvoir.",
        },
        {
          type: "p",
          text: `La page gratuite des [signaux d'embauche](${SEO_PATHS.hiringSignals}) d'Otto montre quelles entreprises ont publié des offres pour un métier ou une compétence ces dernières semaines, d'après leurs propres sites carrières. Cherche le poste que tu vises et regarde si l'entreprise apparaît. Une recherche rapide sur l'actualité de l'entreprise (licenciements, levée de fonds) vaut aussi le coup.`,
        },
      ],
    },
    {
      id: "check-the-post",
      title: "Vérification 4 : l'offre est-elle précise, et demande-t-elle des choses normales ?",
      blocks: [
        {
          type: "p",
          text: "Les vraies offres nomment en général quelque chose de concret : l'équipe, le rattachement hiérarchique, une ville ou un fuseau horaire, des outils, un projet. Une offre qui pourrait décrire ce poste dans n'importe quelle entreprise a peut-être été écrite pour collecter des CV plutôt que pour pourvoir un poste.",
        },
        {
          type: "p",
          text: `Vérifie aussi qu'elle demande à peu près ce que demandent les offres similaires. L'[analyseur d'offres](${SEO_PATHS.jobPostChecker}) gratuit montre combien d'années et quelles compétences citent des offres ouvertes comparables, au même niveau. Un intitulé junior qui demande huit ans d'expérience montre que l'offre n'a pas été rédigée avec soin.`,
        },
      ],
    },
    {
      id: "ask-a-person",
      title: "Vérification 5 : y a-t-il quelqu'un à qui demander ?",
      blocks: [
        {
          type: "p",
          text: "Si l'offre ou la page carrières nomme un recruteur, pose-lui directement la question. Un message d'une ligne suffit :",
        },
        {
          type: "example",
          title: "Une question au recruteur",
          context: "Exemple inventé ; envoyé avant de postuler",
          text: "Bonjour Priya, le poste d'analyste des opérations publié sur votre page carrières m'intéresse. Avant de postuler, l'équipe fait-elle toujours passer des entretiens pour ce poste ? Merci, Alex",
          why: "C'est poli, on peut y répondre en une ligne, et un vrai recruteur sur un poste ouvert dit en général oui et précise ce qu'il cherche.",
        },
      ],
    },
    {
      id: "rules-on-ghost-jobs",
      title: "Les offres fantômes sont-elles illégales ?",
      blocks: [
        {
          type: "p",
          text: `Dans la plupart des pays, aucune règle ne les interdit. Une exception que nous avons vérifiée : en Ontario, au Canada, les employeurs de 25 salariés ou plus doivent indiquer, dans les offres publiques publiées à partir du 1er janvier 2026, si le poste est réellement vacant, et dire aux candidats reçus en entretien si une décision a été prise dans les 45 jours suivant le dernier entretien ([gouvernement de l'Ontario](${ONTARIO_GUIDE}), [Littler](${LITTLER_ONTARIO}), en anglais).`,
        },
        {
          type: "p",
          text: "Des propositions apparaissent et disparaissent ailleurs : vérifie auprès du ministère du Travail de ton pays avant de t'appuyer sur l'une d'elles.",
        },
      ],
    },
    {
      id: "apply-anyway",
      title: "Faut-il postuler quand même ?",
      blocks: [
        {
          type: "p",
          text: "Souvent oui, mais avec moins d'effort. Si une offre rate la plupart des vérifications, envoie ton bon CV standard et passe à la suite ; garde les candidatures sur mesure et les messages personnels pour les offres qui passent le test. Ainsi, une offre fantôme te coûte quelques minutes, pas une soirée.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Pour les offres qui passent le test, colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre pour voir quelles compétences ton CV montre avant d'adapter quoi que ce soit.",
        },
        {
          type: "p",
          text: `Si même les vraies offres ne te répondent pas, le problème vient peut-être du CV, pas du marché : fais [le diagnostic de CV en 10 minutes](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Qu'est-ce qu'une offre fantôme ?",
      answer:
        "Une offre d'emploi pour un poste que l'entreprise ne cherche pas activement à pourvoir, ou pas à court terme. Ce peut être une ancienne annonce jamais retirée, une annonce gardée en ligne pour collecter des CV, ou un poste gelé après sa publication.",
    },
    {
      question: "Comment savoir si une entreprise recrute vraiment ?",
      answer:
        "Vérifie que l'offre est sur la page carrières de l'entreprise, qu'elle est récente, et que l'entreprise a publié d'autres postes dernièrement. La page gratuite des signaux d'embauche d'Otto montre quelles entreprises ont publié des offres pour un métier ces dernières semaines.",
    },
    {
      question: "Y a-t-il des offres fantômes sur LinkedIn, Indeed ou France Travail ?",
      answer:
        "N'importe quel site d'emploi peut en contenir, car les sites se copient les offres et peuvent les garder après la clôture du poste. Vérifier la page carrières de l'entreprise est le moyen le plus rapide d'en avoir le cœur net.",
    },
    {
      question: "Une offre fantôme, est-ce la même chose qu'une fausse offre ?",
      answer:
        "Non. Une offre fantôme vient d'une vraie entreprise qui ne pourvoit pas le poste. Une fausse offre est une arnaque conçue pour te prendre de l'argent ou des données personnelles. Si on te demande de payer, d'encaisser un chèque ou de donner tes coordonnées bancaires très tôt, arrête-toi et vérifie.",
    },
    {
      question: "Les offres fantômes sont-elles illégales ?",
      answer:
        "En général non. L'Ontario, au Canada, oblige désormais les employeurs de 25 salariés ou plus à dire si une offre publique correspond à un poste réellement vacant. Vérifie les règles de ton pays, car elles évoluent.",
    },
  ],
  tools: ["scamCheck", "jobMatch", "resumeChecker"],
  related: [
    "entry-level-jobs-requiring-experience",
    "why-am-i-not-getting-interviews",
    "follow-up-email-after-applying",
  ],
};

export default article;
