import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const CARTA_OPTIONS = "https://carta.com/learn/equity/stock-options/";
const CARTA_EXERCISE_WINDOW =
  "https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/";
const IRS_TOPIC_427 = "https://www.irs.gov/taxtopics/tc427";

const article: BlogArticle = {
  slug: "startup-vs-big-company",
  title: "Start-up ou grande entreprise : quel emploi choisir ?",
  crumb: "Start-up ou grand groupe",
  description:
    "Start-up ou grande entreprise ? Compare salaire, parts, apprentissage, risque et rythme, comprends les BSPCE simplement et décide en six questions.",
  topic: "Start-up",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Une grande entreprise échange en général un peu de liberté contre un salaire plus stable, des avantages et un cadre. Une start-up échange en général un peu de sécurité contre un périmètre plus large, un rythme plus rapide et des parts qui vaudront peut-être quelque chose un jour, ou pas. Aucune n'est meilleure : tout dépend de ta situation financière, du risque que tu acceptes et de ce que tu veux apprendre ensuite.",
  top: {
    kind: "checklist",
    title: "Six questions pour décider",
    intro:
      "Réponds honnêtement. Si la plupart de tes réponses penchent d'un côté, c'est ta direction ; le tableau ci-dessous explique pourquoi.",
    items: [
      "Pourrais-je payer mes factures pendant plusieurs mois si ce poste s'arrêtait du jour au lendemain ?",
      "Est-ce que je veux apprendre beaucoup de choses vite, ou approfondir un domaine avec de bons mentors ?",
      "Suis-je à l'aise avec des priorités floues qui changent d'un mois à l'autre ?",
      "Accepterais-je moins de salaire maintenant contre des parts qui pourraient ne rien valoir ?",
      "Est-ce que je veux un nom connu sur mon CV, ou une histoire sur ce que j'ai construit ?",
      "Ai-je besoin d'un titre de séjour sponsorisé, d'horaires fixes ou d'avantages qu'une petite structure n'offre pas toujours ?",
    ],
  },
  sections: [
    {
      id: "side-by-side",
      title: "Start-up et grande entreprise, côte à côte",
      blocks: [
        {
          type: "table",
          caption: "Comment les deux se comparent en général (chaque entreprise est différente)",
          head: ["", "Start-up", "Grande entreprise"],
          rows: [
            [
              "Salaire",
              "Souvent plus bas au début ; plus proche du marché à mesure que l'entreprise grandit",
              "En général stable, avec des grilles de salaires et des augmentations régulières",
            ],
            [
              "Parts",
              "BSPCE ou stock-options courants ; ils ne valent quelque chose que si l'entreprise est vendue ou entre en Bourse",
              "Souvent des actions gratuites d'une société cotée, que tu peux vendre une fois acquises",
            ],
            [
              "Avantages",
              "Très variables ; parfois réduits au minimum légal au tout début",
              "En général plus complets, avec des règles claires",
            ],
            [
              "Périmètre",
              "Large : tu feras un peu de plusieurs métiers",
              "Plus étroit et plus profond, avec une fiche de poste claire",
            ],
            [
              "Apprentissage",
              "Rapide et autodidacte, sur le terrain",
              "Structuré, avec formations et mentors",
            ],
            [
              "Rythme",
              "Rapide ; les plans changent souvent",
              "Plus lent ; plus de process et de validations",
            ],
            [
              "Risque",
              "L'entreprise peut manquer d'argent ou changer de cap",
              "Les plans sociaux existent aussi, mais l'entreprise disparaît rarement",
            ],
            [
              "Ce que dit ton CV",
              "Ce que tu as construit et porté",
              "Un nom connu et un niveau clair",
            ],
          ],
        },
        {
          type: "p",
          text: "La taille n'est pas tout. Un bon manager et une bonne équipe comptent souvent plus que le type d'entreprise.",
        },
      ],
    },
    {
      id: "pay-and-equity",
      title: "Salaire et parts : les bases, simplement",
      blocks: [
        {
          type: "note",
          text: "Ceci est une information générale, pas un conseil financier ou fiscal. Les conditions varient selon l'entreprise et le pays ; lis tes propres documents et parle à un professionnel de la fiscalité avant de décider.",
        },
        {
          type: "ul",
          items: [
            "**Les stock-options** (et en France, le plus souvent, les **BSPCE**) te donnent le droit d'acheter plus tard des actions de l'entreprise à un prix fixé, le **prix d'exercice**. Tu paies ce prix pour les **exercer**.",
            `**L'acquisition (vesting)** est la façon dont tu gagnes tes options avec le temps. Un calendrier courant : quatre ans avec un **cliff d'un an**. Rien n'est acquis avant ton premier anniversaire, puis le reste s'acquiert par étapes régulières ([Carta](${CARTA_OPTIONS}), en anglais).`,
            `**Le délai d'exercice** est le temps dont tu disposes pour acheter tes options acquises après ton départ. Selon Carta, il est souvent de 90 jours, après quoi les options non exercées expirent ([Carta](${CARTA_EXERCISE_WINDOW}), en anglais).`,
            `**La fiscalité** dépend du type. Aux États-Unis, l'IRS distingue les ISO des options non qualifiées, et l'impôt peut tomber à l'attribution, à l'exercice ou à la vente selon le type ([IRS](${IRS_TOPIC_427}), en anglais). En France, les BSPCE ont leur propre régime : renseigne-toi avant d'exercer.`,
            "**La dilution :** quand une start-up lève des fonds, elle émet de nouvelles actions, donc chaque action existante représente une part plus petite de l'entreprise.",
          ],
        },
        {
          type: "p",
          text: "La façon honnête de comparer deux offres : compte le salaire comme du salaire, et vois les parts d'une start-up comme un bonus possible sur lequel tu ne peux pas compter. Si tu ne prendrais le poste en start-up que pour les parts, réfléchis encore.",
        },
      ],
    },
    {
      id: "learning",
      title: "Apprendre : large ou profond",
      blocks: [
        {
          type: "p",
          text: "En start-up, tu apprends en faisant ce qu'il y a à faire : le développeur qui parle aussi aux clients, la marketeuse qui met en place les outils d'analyse. Tu travailleras souvent sur des sujets avant de te sentir prêt. On apprend vite, mais personne ne vérifie forcément ton travail de près.",
        },
        {
          type: "p",
          text: "En grande entreprise, tu apprends bien un domaine, avec des gens qui le pratiquent depuis des années, des revues de code, des guides de style et des formations. C'est plus lent, mais les habitudes que tu prends te suivront partout.",
        },
        {
          type: "p",
          text: "En début de carrière, beaucoup apprécient l'accompagnement d'une grande structure ; d'autres veulent la polyvalence d'une start-up. Demande-toi quel manque dans tes compétences tu veux combler en priorité.",
        },
      ],
    },
    {
      id: "risk",
      title: "Le risque : ce qui peut mal tourner",
      blocks: [
        {
          type: "ul",
          items: [
            "**En start-up :** l'argent vient à manquer, le produit change de cap ou ton poste disparaît quand les priorités bougent. Demande combien de mois de trésorerie il reste à l'entreprise (son runway) avant de la rejoindre.",
            "**En grande entreprise :** plans sociaux, réorganisations et gels des embauches, souvent décidés loin de ton équipe. Ton projet peut être arrêté pour des raisons que tu n'entendras jamais.",
          ],
        },
        {
          type: "p",
          text: `Dans les deux cas, garde quelques mois d'épargne si tu peux, et tiens ton CV à jour. Pour les questions qui révèlent le niveau de risque d'une start-up, vois [les questions à poser à une start-up avant de la rejoindre](${blogPath("questions-to-ask-a-startup-before-joining")}).`,
        },
      ],
    },
    {
      id: "pace-and-structure",
      title: "Rythme et cadre",
      blocks: [
        {
          type: "p",
          text: "Les start-up vont vite parce qu'elles n'ont pas le choix : une décision qui prend un mois de réunions dans un grand groupe peut se prendre en un après-midi. Le prix à payer, c'est moins de clarté : les priorités bougent, les process sont légers et tu décideras souvent seul.",
        },
        {
          type: "p",
          text: "Les grandes entreprises ont plus de cadre : des niveaux clairs, des entretiens annuels, des horaires fixes dans beaucoup d'équipes, et quelqu'un dont le rôle est de t'aider à progresser. Certains trouvent ça rassurant, d'autres trop lent.",
        },
      ],
    },
    {
      id: "who-each-fits",
      title: "À qui chacune convient",
      blocks: [
        {
          type: "table",
          caption: "Le verdict en bref",
          head: ["Choisis une start-up si", "Choisis une grande entreprise si"],
          rows: [
            [
              "Tu as de l'épargne et peux vivre un moment avec des revenus incertains",
              "Tu as besoin d'un salaire stable, d'avantages complets ou d'un titre de séjour sponsorisé",
            ],
            [
              "Tu apprends mieux en faisant plusieurs choses à la fois",
              "Tu veux des compétences pointues et des mentors dans un domaine",
            ],
            [
              "Tu veux porter un sujet entier très tôt",
              "Tu veux un niveau clair et un chemin vers le suivant",
            ],
            [
              "Tu crois en ce produit et en cette équipe en particulier",
              "Tu veux un nom connu sur ton CV pour la suite",
            ],
          ],
        },
        {
          type: "p",
          text: "Il existe aussi une voie du milieu : une start-up plus mûre, avec un vrai chiffre d'affaires, paie souvent plus près du marché et va quand même vite.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Et ensuite",
      blocks: [
        {
          type: "p",
          text: `Tu penches pour une start-up ? Parcours les [dernières offres en start-up](${SEO_PATHS.startupJobs}), puis lis [comment trouver un emploi en start-up](${blogPath("how-to-find-startup-jobs")}) et [comment entrer dans une start-up YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Quel que soit ton choix, colle une offre et ton CV dans l'outil gratuit de compatibilité avec l'offre pour voir quelles compétences de l'offre ton CV montre déjà.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Vaut-il mieux travailler en start-up ou dans une grande entreprise ?",
      answer:
        "Aucune n'est meilleure pour tout le monde. Une start-up convient à qui supporte le risque et veut un périmètre large et du rythme ; une grande entreprise, à qui veut un salaire stable, un cadre et des compétences pointues. L'équipe et le manager comptent souvent plus que la taille.",
    },
    {
      question: "Les start-up paient-elles moins que les grandes entreprises ?",
      answer:
        "Souvent en salaire au début, moins souvent plus tard. Les start-up ajoutent en général des BSPCE ou des stock-options, qui ne valent quelque chose que si l'entreprise est vendue ou entre en Bourse : compare salaire avec salaire.",
    },
    {
      question: "Les parts d'une start-up valent-elles quelque chose ?",
      answer:
        "Elles peuvent, mais seulement si l'entreprise est vendue ou entre en Bourse à un bon prix, et beaucoup de start-up n'y arrivent jamais. Vois-les comme un bonus possible, lis les conditions d'acquisition et d'exercice, et parle à un professionnel de la fiscalité avant d'exercer.",
    },
    {
      question: "Un jeune diplômé doit-il rejoindre une start-up ?",
      answer:
        "C'est un bon endroit pour apprendre vite, mais tu seras moins encadré. Si tu trouves une start-up avec des gens expérimentés dans ton équipe, tu as un peu des deux.",
    },
    {
      question: "Un poste en start-up est-il plus risqué ?",
      answer:
        "En général oui, parce que l'entreprise elle-même peut manquer d'argent. Les grands groupes font aussi des plans sociaux, cela dit. Demande à une start-up son runway et sa dernière levée avant de la rejoindre.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "questions-to-ask-a-startup-before-joining",
    "how-to-find-startup-jobs",
    "how-to-get-a-job-at-a-yc-startup",
  ],
};

export default article;
