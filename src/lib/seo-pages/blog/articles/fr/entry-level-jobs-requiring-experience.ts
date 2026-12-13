import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, examplePath } from "../../../paths";

const SHRM_2018 =
  "https://www.shrm.org/mena/topics-tools/news/talent-acquisition/entry-level-experience-requirements-hurting-hiring";
const THRIVE_2018 =
  "https://community.thriveglobal.com/survey-61-of-entry-level-jobs-require-3-years-of-experience";
const TALEO_REQUIRED =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html";

const article: BlogArticle = {
  slug: "entry-level-jobs-requiring-experience",
  title: "Poste junior mais expérience exigée : postuler quand même ?",
  crumb: "Débutant et expérience exigée",
  description:
    "Une offre pour débutant demande 2 ou 3 ans d'expérience. Quand c'est une vraie règle, quand postuler quand même, et comment montrer stages et projets.",
  topic: "Recherche d'emploi",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Une offre « débutant » qui demande deux ou trois ans d'expérience, c'est courant, et le chiffre n'est pas toujours une règle stricte. Voici comment distinguer un impératif d'un souhait, quand postuler quand même, et comment montrer l'expérience que tu as vraiment.",
  top: {
    kind: "checklist",
    title: "Postuler ou passer : le test en deux minutes",
    intro:
      "Parcours cette liste avec l'offre sous les yeux. Si la plupart des réponses disent « postuler », postule, et dis clairement ce que tu as.",
    items: [
      "Le nombre d'années est-il sous « Requis » ou « Profil recherché », ou sous « Souhaité » ou « Un plus » ? Souhaité veut dire : postule.",
      "Le formulaire de candidature te demande-t-il ton nombre d'années ? Réponds honnêtement. Cette seule question peut t'écarter.",
      "La vraie exigence est-elle un diplôme, une habilitation ou un titre de séjour ? Ceux-là sont en général fermes.",
      "Peux-tu montrer la plupart des compétences demandées avec un exemple réel tiré d'un emploi, d'un stage, d'une alternance, d'un projet ou d'un cours ?",
      "L'offre dit-elle « ou expérience équivalente » ? Alors projets, stages et petits boulots peuvent compter.",
      "L'intitulé est junior mais les missions sont seniors, comme encadrer une équipe ou gérer un budget ? Le poste est mal étiqueté. Passe ton tour.",
      "L'offre est-elle récente, et l'entreprise a-t-elle l'air réelle ? Vérifie avant de passer une heure sur le formulaire.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "En bref : souvent, oui, postule",
      blocks: [
        {
          type: "p",
          text: "Un nombre d'années dans une offre remplace en général une liste de compétences. Si tu sais faire l'essentiel de ce que décrit l'offre, que les années sont indiquées comme souhaitées et que le formulaire ne te demande pas de les confirmer, postule. Si le formulaire demande « Avez-vous au moins deux ans d'expérience ? » et que la réponse honnête est non, passe ton tour ou attends-toi à un refus rapide.",
        },
        {
          type: "p",
          text: `Ce n'est pas nouveau. En 2018, TalentWorks a étudié plus de 95 000 offres d'emploi aux États-Unis et constaté que la plupart des offres « débutant » à temps plein demandaient au moins trois ans d'expérience, comme l'a rapporté la [SHRM](${SHRM_2018}) (en anglais). Ces chiffres datent, mais quiconque parcourt les sites d'emploi aujourd'hui voit la même tendance.`,
        },
        {
          type: "p",
          text: `Le même [compte rendu de cette étude](${THRIVE_2018}) (en anglais) cite Alison Green, du blog Ask a Manager, pour qui les exigences d'une offre ressemblent plus à une liste de souhaits qu'à des règles : si tu penses pouvoir faire le travail, postule quand même.`,
        },
      ],
    },
    {
      id: "why-they-ask",
      title: "Pourquoi les postes débutants demandent de l'expérience",
      blocks: [
        {
          type: "ul",
          items: [
            "**L'offre a été copiée.** Beaucoup d'offres partent d'une ancienne annonce ou d'un modèle, et la ligne sur les années vient avec.",
            "**C'est un filtre de volume.** Un chiffre réduit vite une grosse pile. Le manager peut très bien vouloir parler à quelqu'un qui a fait un bon stage.",
            "**« Débutant » veut dire autre chose.** Sur certains sites d'emploi, ça signifie « pas manager », pas « sans expérience ».",
            "**Ils veulent quelqu'un d'opérationnel vite.** Les années servent à estimer le temps de formation. Montre qu'il t'en faut moins, et le chiffre compte moins.",
          ],
        },
      ],
    },
    {
      id: "must-have-or-nice-to-have",
      title: "Impératif ou simple souhait ? Comment lire l'offre",
      blocks: [
        {
          type: "p",
          text: "La plupart des offres séparent leur liste, même sans le dire. Lis-la comme le ferait un recruteur :",
        },
        {
          type: "table",
          caption: "À quel point chaque exigence est-elle ferme ?",
          head: ["L'offre dit", "Degré de fermeté habituel", "Que faire"],
          rows: [
            [
              "Requis, Prérequis, Indispensable",
              "Ferme, surtout si le formulaire pose la question",
              "Postuler si tu y réponds, ou si tu t'en approches avec une vraie expérience",
            ],
            [
              "Souhaité, Apprécié, Un plus, Idéalement",
              "Souple",
              "Postuler si tu remplis la liste des exigences requises",
            ],
            [
              "« 2 ans minimum ou expérience équivalente »",
              "Souple sur l'origine de l'expérience",
              "Compter stages, alternance, projets, petits boulots et bénévolat",
            ],
            [
              "Un diplôme, une certification ou une habilitation « exigés »",
              "Souvent ferme, parfois imposé par la loi",
              "Passer ton tour sauf si tu l'as, ou s'il est en cours et qu'ils l'acceptent",
            ],
            [
              "Autorisation de travailler dans le pays",
              "Ferme",
              "Répondre honnêtement à la question du formulaire",
            ],
          ],
        },
        {
          type: "p",
          text: `Certains logiciels de recrutement (ATS) officialisent cette séparation. Dans Oracle Taleo, l'employeur marque les compétences et les questions comme Required ou Asset, et les recruteurs peuvent n'afficher que les candidats qui remplissent toutes les exigences Required ([doc Oracle](${TALEO_REQUIRED}), en anglais). Un Asset est un plus, pas une barrière. Le [guide Taleo](${atsPath("taleo")}) en dit plus.`,
        },
      ],
    },
    {
      id: "the-years-question",
      title: "Méfie-toi de la question sur les années dans le formulaire",
      blocks: [
        {
          type: "p",
          text: "La formulation de l'offre est une chose. Une question dans le formulaire de candidature en est une autre. Quand un formulaire demande « Combien d'années d'expérience avez-vous sur Salesforce ? » ou « Avez-vous deux ans d'expérience ou plus en marketing ? », l'employeur a peut-être réglé le logiciel pour écarter automatiquement certaines réponses. Greenhouse, Workday, Taleo et d'autres le permettent.",
        },
        {
          type: "p",
          text: `Réponds honnêtement, à chaque fois. Un refus dû à une réponse honnête te coûte une offre ; une fausse réponse découverte en entretien ou lors d'une vérification de références peut te coûter le poste. [Pourquoi tu reçois un refus quelques minutes après avoir postulé](${blogPath("instant-rejection-knockout-questions")}) explique comment ces questions fonctionnent dans chaque logiciel.`,
        },
      ],
    },
    {
      id: "what-counts",
      title: "Ce qui compte comme expérience",
      blocks: [
        {
          type: "p",
          text: "Plus que tu ne le penses, tant que tu peux décrire ce que tu as fait. Tout ceci peut compter, surtout quand l'offre dit « ou équivalent » :",
        },
        {
          type: "ul",
          items: [
            "**Les stages et l'alternance**, rémunérés ou non.",
            "**Les jobs étudiants et petits boulots**, même hors de ton domaine, pour des compétences comme la relation client, l'organisation ou la gestion de caisse.",
            "**Les projets** : un projet de fin d'études, un mémoire, une pièce de portfolio, une appli que tu as créée, une campagne menée pour une association.",
            "**Les missions en freelance**, y compris de petites missions pour des commerces locaux.",
            "**Le bénévolat** où tu as fait un vrai travail, comme organiser une collecte de fonds ou gérer les réseaux sociaux d'une association.",
            "**Les postes d'assistant de recherche, le travail en laboratoire et le tutorat.**",
            "**Le service civique et le service militaire.**",
          ],
        },
        {
          type: "note",
          text: "Quand un formulaire demande un nombre d'années, ne compte que ce que tu pourrais détailler en entretien. Si la question parle d'« expérience professionnelle », les stages comptent en général, les projets de cours en général non. En cas de doute, arrondis à la baisse.",
        },
      ],
    },
    {
      id: "show-it",
      title: "Comment le montrer sur ton CV",
      blocks: [
        {
          type: "p",
          text: "Présente-la comme un emploi : un intitulé, un lieu, des dates, et deux ou trois lignes sur ce que tu as fait et ce que ça a donné. Reprends les mots de l'offre pour les compétences que tu as vraiment utilisées.",
        },
        {
          type: "example",
          title: "Un projet associatif, présenté comme une expérience",
          context:
            "Exemple inventé, pour un poste junior en marketing qui demande 2 ans d'expérience",
          text: "Responsable marketing, café associatif étudiant (bénévole), sept. 2025 à mai 2026. Planification et publication de trois posts Instagram par semaine ; compte passé d'environ 300 à environ 1 100 abonnés en deux semestres. Lancement d'une carte de fidélité que le café utilise toujours.",
          why: "Ça se lit comme un emploi, ça nomme le travail que demande l'offre, et les chiffres sont honnêtes, arrondis, et faciles à expliquer en entretien.",
        },
        {
          type: "p",
          text: `Pas de chiffres à montrer ? [Comment chiffrer ton CV sans chiffres](${blogPath("quantify-resume-without-numbers")}) montre quoi compter à la place. L'[exemple de CV de jeune diplômé](${examplePath("new-grad")}) montre comment la page s'organise, et le [vérificateur de lignes de CV](${SEO_PATHS.bulletChecker}) gratuit signale les lignes qui commencent faiblement ou oublient un résultat.`,
        },
      ],
    },
    {
      id: "check-one-post",
      title: "Vérifie une offre avant de postuler",
      blocks: [
        {
          type: "p",
          text: `Colle une offre dans l'[analyseur d'offres](${SEO_PATHS.jobPostChecker}) gratuit pour comparer l'expérience et les compétences demandées avec des offres similaires. Si elle demande bien plus que les autres, c'est souvent le signe d'une annonce copiée ou d'un poste mal étiqueté.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle ensuite ton CV et l'offre dans l'outil gratuit de compatibilité avec l'offre. Il liste les compétences citées par l'offre et celles que ton CV montre, pour savoir quoi ajouter avant de postuler.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Dois-je postuler si l'offre demande 2 ans et que j'en ai 1 ?",
      answer:
        "En général oui, si tu remplis la plupart des autres exigences et que le formulaire ne te demande pas de confirmer deux ans. Mets bien en avant l'année que tu as, ainsi que les stages ou projets qui couvrent les mêmes compétences.",
    },
    {
      question: "Un stage compte-t-il comme expérience ?",
      answer:
        "Oui, dans la plupart des cas, tout comme l'alternance. Présente-le comme un emploi, avec ce que tu as fait et ce que ça a donné. Si un formulaire demande précisément une expérience professionnelle à temps plein, réponds à la question telle qu'elle est posée.",
    },
    {
      question: "Est-ce malhonnête de postuler sans les années demandées ?",
      answer:
        "Non. Postuler, c'est demander à être étudié. Ça ne devient un problème que si tu revendiques une expérience que tu n'as pas, sur le CV ou dans une réponse au formulaire.",
    },
    {
      question: "Que veut dire « ou expérience équivalente » ?",
      answer:
        "Que l'employeur accepte des compétences acquises ailleurs que dans un emploi à temps plein : stages, alternance, projets, freelance ou études. Montre d'où vient chaque compétence demandée.",
    },
    {
      question: "Pourquoi les postes débutants exigent-ils de l'expérience ?",
      answer:
        "Souvent, l'offre a été copiée d'une ancienne annonce, le chiffre sert de filtre rapide face à une grosse pile, ou l'équipe espère quelqu'un qui demandera moins de formation. Les compétences derrière le chiffre comptent plus que le chiffre.",
    },
  ],
  tools: ["jobMatch", "bulletChecker", "resumeChecker"],
  related: [
    "instant-rejection-knockout-questions",
    "quantify-resume-without-numbers",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
