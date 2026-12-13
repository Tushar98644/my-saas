import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, startupFacetPath } from "../../../paths";

const YC_FIRST_ENGINEER = "https://www.ycombinator.com/blog/how-to-hire-your-first-engineer";
const YC_JOBS = "https://www.ycombinator.com/jobs";
const YC_DIRECTORY = "https://www.ycombinator.com/blog/the-yc-directory";
const HN_JOBS = "https://news.ycombinator.com/jobs";
const HN_FAQ = "https://news.ycombinator.com/newsfaq.html";

const article: BlogArticle = {
  slug: "how-to-get-a-job-at-a-yc-startup",
  title: "Comment décrocher un poste dans une start-up YC",
  crumb: "Poste en start-up YC",
  description:
    "Comment recrutent les start-up Y Combinator, comment utiliser Work at a Startup, ce que cherchent les fondateurs, et un message type pour leur écrire.",
  topic: "Start-up",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "La plupart des start-up YC sont petites, et ce sont les fondateurs qui recrutent eux-mêmes. Les meilleures portes d'entrée sont le site d'emploi de YC, Work at a Startup, où les fondateurs peuvent te trouver, et un message court et précis à un fondateur à propos de son produit. Montre que tu as déjà construit ou fait ce dont il a besoin, et qu'on travaille facilement avec toi.",
  top: {
    kind: "template",
    title: "Un message à un fondateur YC",
    intro:
      "Utilise d'abord le produit, puis envoie ce message par mail ou sur LinkedIn. Reste sous la centaine de mots environ.",
    parts: [
      {
        label: "Accroche",
        hint: "Montre que tu connais son produit",
        text: "Bonjour [prénom], j'[utilise / teste / suis] [produit] depuis [durée ou usage], et [un point précis que tu as remarqué : une fonctionnalité que tu aimes, un problème qu'il résout, un détail que tu améliorerais].",
      },
      {
        label: "Preuve",
        hint: "Un fait qui montre que tu peux aider",
        text: "Je suis [ton métier] et j'ai [la chose la plus pertinente que tu as construite, lancée, vendue ou réparée, avec un chiffre si tu en as un]. J'ai vu que vous recrutez un(e) [poste] [sur Work at a Startup / sur votre page carrières].",
      },
      {
        label: "Demande",
        hint: "Petite, et facile à accepter",
        text: "Seriez-vous d'accord pour un appel de 15 minutes cette semaine ou la suivante ? Voici [un lien vers ton travail, ton portfolio ou ton GitHub]. Merci, [ton nom]",
      },
    ],
  },
  sections: [
    {
      id: "how-yc-startups-hire",
      title: "Comment recrutent les start-up YC",
      blocks: [
        {
          type: "p",
          text: `Dans une entreprise de quelques personnes, il n'y a pas d'équipe recrutement. Les fondateurs rédigent l'offre, lisent les candidatures et mènent les entretiens. Les conseils de YC aux fondateurs, signés Harj Taggar, placent le réseau personnel en tête : c'est de loin la source la plus importante, et embaucher quelqu'un avec qui on a déjà travaillé reste la meilleure option ([Y Combinator](${YC_FIRST_ENGINEER}), en anglais).`,
        },
        {
          type: "p",
          text: "Le même texte décrit un processus court : un premier échange avant les entretiens sur place, les entretiens sur place, puis une offre, la rapidité comptant à chaque étape. Il note aussi que rejoindre une start-up parmi les premiers salariés engage bien plus que rejoindre un grand groupe : les fondateurs soignent donc leur argumentaire. Attends-toi à ce qu'ils te vendent l'entreprise autant qu'ils te testent.",
        },
        {
          type: "p",
          text: "Ce que ça veut dire pour toi : entre dans le champ de vision des fondateurs, via le site d'emploi de YC, un contact commun ou un message direct, et rends-leur le « oui » facile et rapide.",
        },
      ],
    },
    {
      id: "work-at-a-startup",
      title: "Bien utiliser Work at a Startup",
      blocks: [
        {
          type: "p",
          text: `Work at a Startup est le site d'emploi de YC, et il ne liste que des entreprises YC. YC explique qu'on peut y postuler à des milliers d'offres avec un seul profil, et laisser les fondateurs te contacter ou parcourir les entreprises en toute discrétion ([Y Combinator](${YC_JOBS}), en anglais). Les métiers couvrent la tech, le design, le produit, la vente, le marketing, le support, les opérations, le recrutement et les sciences, avec une section télétravail.`,
        },
        {
          type: "ol",
          items: [
            "**Écris ton profil pour un fondateur qui le survole tard le soir.** Commence par ce que tu as construit, vendu ou piloté, en une ou deux lignes chiffrées.",
            "**Dis ce que tu veux.** Le poste, le stade, le lieu ou le télétravail, et si tu as besoin d'un visa. Les profils flous reçoivent moins de messages.",
            "**Mets des preuves en lien.** Un GitHub, un portfolio, un produit lancé, une présentation commerciale que tu as écrite. Les fondateurs cliquent souvent avant de lire.",
            "**Postule à une liste courte.** Lis le site de chaque entreprise et garde celles dont le problème te plairait pendant des années.",
            "**Réponds vite.** Quand un fondateur t'écrit, réponds le jour même si tu peux.",
          ],
        },
        {
          type: "p",
          text: `L'annuaire public des entreprises YC a aussi un filtre pour celles qui recrutent ([blog YC](${YC_DIRECTORY}), en anglais). Sers-t'en pour te renseigner sur une entreprise avant de postuler.`,
        },
      ],
    },
    {
      id: "what-founders-look-for",
      title: "Ce que cherchent les fondateurs",
      blocks: [
        {
          type: "p",
          text: `YC conseille aux fondateurs d'écrire les critères de leur « recrue idéale » en deux groupes, avec des questions comme « est-ce un bon ingénieur ? » et « travaillerais-je efficacement avec cette personne ? », et de peser les forces contre les faiblesses plutôt que de tout exiger ([Y Combinator](${YC_FIRST_ENGINEER}), en anglais). En pratique, ça revient souvent à :`,
        },
        {
          type: "ul",
          items: [
            "**La preuve que tu avances avec peu de consignes.** Ce que tu as livré, signé ou réparé toi-même, pas seulement ce qu'a fait ton équipe.",
            "**De la polyvalence.** Dans une petite entreprise, tu feras des morceaux de trois métiers. Montre tes à-côtés : l'ingénieur qui parlait aux clients, la marketeuse qui écrivait du SQL.",
            "**Un vrai intérêt pour leur problème.** Avoir utilisé le produit ou travaillé dans leur secteur compte beaucoup.",
            "**Quelqu'un avec qui il est facile de travailler.** Des écrits clairs, des réponses rapides et des réponses franches en entretien font partie du test.",
          ],
        },
        {
          type: "note",
          text: "Cette liste est notre lecture des conseils de YC aux fondateurs, pas une grille publiée par une entreprise YC. Chaque fondateur recrute à sa façon.",
        },
      ],
    },
    {
      id: "outreach-that-works",
      title: "Une prise de contact qui fonctionne",
      blocks: [
        {
          type: "ol",
          items: [
            "**Utilise d'abord le produit,** ou lis sa documentation et ses annonces de lancement. Ta première ligne doit le prouver.",
            "**Trouve le bon fondateur.** Le CTO pour les postes tech, le CEO pour la plupart des autres. Les noms figurent sur la page de l'entreprise dans l'annuaire YC et sur son site.",
            "**Envoie le message en trois parties ci-dessus.** Une accroche, une preuve, une petite demande.",
            "**Relance une fois,** environ une semaine plus tard, avec du nouveau : une idée rapide, un bug que tu as trouvé, un petit travail.",
            "**Postule aussi dans les règles.** Le message ne remplace pas la candidature ; il fait en sorte que quelqu'un la lise.",
          ],
        },
        {
          type: "example",
          title: "Un message rempli",
          context: "Exemple inventé ; une designer écrit à un fondateur YC",
          text: "Bonjour Sam, j'utilise Tidepool depuis un mois pour planifier les sprints de mon équipe, et la vue où l'on glisse une tâche pour la replanifier est la meilleure que j'aie vue ; en revanche, l'écran vide des nouveaux projets a dérouté deux de mes collègues. Je suis product designer et j'ai refait l'onboarding d'un SaaS de 40 personnes, ce qui a réduit de moitié environ les tickets liés à la configuration. J'ai vu que vous recrutez un founding designer sur Work at a Startup. Un appel de 15 minutes la semaine prochaine ? Portfolio : [lien]. Merci, Lee",
          why: "Il montre un usage réel, apporte une petite remarque utile, donne un résultat pertinent et demande très peu.",
        },
      ],
    },
    {
      id: "hacker-news",
      title: "N'oublie pas Hacker News",
      blocks: [
        {
          type: "p",
          text: `Y Combinator gère Hacker News, où paraissent des offres de start-up financées par YC, les autres étant listées sur sa [page jobs](${HN_JOBS}) ([FAQ Hacker News](${HN_FAQ}), en anglais). Le fil mensuel « Who is hiring? » contient aussi beaucoup d'entreprises YC, souvent avec l'adresse mail d'un fondateur dans le message.`,
        },
        {
          type: "p",
          text: `Pour les autres endroits où les start-up publient leurs offres, vois [comment trouver un emploi en start-up](${blogPath("how-to-find-startup-jobs")}).`,
        },
      ],
    },
    {
      id: "the-application",
      title: "Rends ta candidature facile à accepter",
      blocks: [
        {
          type: "p",
          text: `Beaucoup d'entreprises YC reçoivent les candidatures sur leurs propres pages d'offres, hébergées sur un logiciel de recrutement (ATS) ; Otto rassemble leurs postes ouverts sur une page d'[offres dans les start-up Y Combinator](${startupFacetPath("yc")}). Garde un CV court et ciblé sur le poste, avec ton meilleur résultat en haut de chaque expérience.`,
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre pour voir quelles compétences l'offre cite et lesquelles ton CV montre.",
        },
        {
          type: "p",
          text: `Avec ${PLANS.pro.name}, l'extension Chrome d'Otto remplit les formulaires de candidature Greenhouse, Lever, Ashby et Workday à partir de ton CV et de tes réponses enregistrées ; tu vérifies chaque réponse et tu cliques sur Envoyer. Vois les [tarifs](/pricing). Tu veux d'abord vérifier ton fichier ? Le [vérificateur de CV](${SEO_PATHS.resumeChecker}) gratuit montre ce qu'un logiciel de recrutement en lit.`,
        },
      ],
    },
    {
      id: "before-you-say-yes",
      title: "Avant de dire oui",
      blocks: [
        {
          type: "p",
          text: `Le nom YC dit qu'une entreprise a été admise dans un programme sélectif ; il ne dit pas combien d'argent il lui reste ni comment fonctionnent tes parts. Renseigne-toi sur la trésorerie disponible (le « runway »), la dernière levée, l'équipe et les conditions de l'equity avant d'accepter. Nos [questions à poser à une start-up avant de la rejoindre](${blogPath("questions-to-ask-a-startup-before-joining")}) les couvrent, et [start-up ou grande entreprise](${blogPath("startup-vs-big-company")}) t'aide si tu compares une offre de chaque.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Comment postuler dans les start-up YC ?",
      answer:
        "Crée un profil sur Work at a Startup, où tu peux postuler aux offres des entreprises YC et laisser les fondateurs te contacter. Tu peux aussi postuler sur la page carrières de chaque entreprise et via les fils d'offres de Hacker News.",
    },
    {
      question: "Les start-up YC recrutent-elles sans expérience en start-up ?",
      answer:
        "Oui. Ce qui compte, c'est la preuve que tu avances avec peu de consignes et qu'on travaille bien avec toi. Montre ce que tu as construit, vendu ou piloté toi-même, et pourquoi leur problème t'intéresse.",
    },
    {
      question: "Work at a Startup est-il gratuit pour les candidats ?",
      answer:
        "Nous n'avons trouvé aucun frais pour les candidats sur les pages emploi de YC : tu t'inscris avec un compte YC et tu postules. Vérifie les conditions actuelles sur le site lui-même.",
    },
    {
      question: "Faut-il écrire directement à un fondateur YC ?",
      answer:
        "Oui, brièvement. Montre que tu as utilisé le produit, donne un fait qui prouve que tu peux aider et demande un court appel. Postule ensuite aussi par la voie normale, pour que ta candidature soit enregistrée.",
    },
    {
      question: "Les start-up YC parrainent-elles des visas ?",
      answer:
        "Certaines oui, d'autres non ; ça dépend de l'entreprise et du poste. Indique dans ton profil si tu as besoin d'un visa et pose la question dès le premier échange.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [
    "how-to-find-startup-jobs",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
