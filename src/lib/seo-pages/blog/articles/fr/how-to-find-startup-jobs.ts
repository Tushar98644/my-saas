import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const GOOGLE_SITE =
  "https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site";
const YC_JOBS = "https://www.ycombinator.com/jobs";
const YC_DIRECTORY = "https://www.ycombinator.com/blog/the-yc-directory";
const HN_FAQ = "https://news.ycombinator.com/newsfaq.html";
const HN_WHOISHIRING = "https://news.ycombinator.com/submitted?id=whoishiring";
const HN_JOBS = "https://news.ycombinator.com/jobs";
const A16Z_JOBS = "https://jobs.a16z.com/jobs";
const WELLFOUND = "https://wellfound.com";
const BUILT_IN = "https://builtin.com";
const WTTJ = "https://www.welcometothejungle.com";
const SEC_FORM_D =
  "https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d";
const SEC_EDGAR = "https://www.sec.gov/edgar/search/";
const YC_FIRST_ENGINEER = "https://www.ycombinator.com/blog/how-to-hire-your-first-engineer";

const article: BlogArticle = {
  slug: "how-to-find-startup-jobs",
  title: "Emploi en start-up : 7 pistes au-delà de LinkedIn",
  crumb: "Emploi en start-up",
  description:
    "Où les start-up publient leurs offres : pages Ashby, Greenhouse et Lever, Work at a Startup, Hacker News, les fonds. Et comment juger une start-up.",
  topic: "Start-up",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Les start-up publient souvent une offre d'abord sur leur propre page carrières, et beaucoup ne paient jamais pour la diffuser ailleurs. Pour les trouver, cherche dans les logiciels de recrutement qu'elles utilisent (Ashby, Greenhouse, Lever), sur Work at a Startup de YC, dans le fil mensuel d'offres de Hacker News et sur les pages emploi des fonds d'investissement, puis filtre par stade avant de postuler.",
  top: {
    kind: "checklist",
    title: "Sept endroits où les start-up publient leurs offres",
    intro:
      "Descends la liste dans l'ordre. Les deux premières pistes couvrent le plus de start-up ; les autres trouvent celles qui n'arrivent jamais sur les grands sites d'emploi.",
    items: [
      "Leurs propres pages d'offres sur Ashby, Greenhouse et Lever, trouvées avec une recherche Google site:",
      "Work at a Startup de YC, pour les offres des entreprises financées par Y Combinator",
      "Le fil « Who is hiring? » de Hacker News, publié le premier jour ouvré de chaque mois",
      "Les pages emploi des fonds d'investissement, qui listent les offres des entreprises qu'ils financent",
      "Les sites d'emploi spécialisés start-up comme Welcome to the Jungle, Wellfound et Built In",
      "Les annonces de levées de fonds et, aux États-Unis, les déclarations Form D à la SEC",
      "Les fondateurs et les premiers salariés eux-mêmes, avec un message court et direct",
    ],
  },
  sections: [
    {
      id: "their-own-job-boards",
      title: "1. Cherche sur les pages d'offres des start-up elles-mêmes",
      blocks: [
        {
          type: "p",
          text: `La plupart des start-up financées par du capital-risque font tourner leur page carrières sur un logiciel de recrutement (ATS), et les pages d'offres vivent à l'adresse de ce logiciel. Tu peux chercher directement dans ces adresses avec l'opérateur site: de Google, qui permet de limiter les résultats à un domaine, une URL ou un début d'URL ([Google Search Central](${GOOGLE_SITE}), en anglais).`,
        },
        {
          type: "table",
          caption: "Où vivent les pages d'offres des start-up, et une recherche à essayer",
          head: ["Logiciel de recrutement", "Adresse des offres", "Exemple de recherche"],
          rows: [
            ["Ashby", "jobs.ashbyhq.com", "site:jobs.ashbyhq.com « founding engineer » Paris"],
            [
              "Greenhouse",
              "job-boards.greenhouse.io",
              "site:job-boards.greenhouse.io « product designer » remote",
            ],
            ["Lever", "jobs.lever.co", "site:jobs.lever.co « account executive » France"],
          ],
        },
        {
          type: "p",
          text: "Ajoute une ville, « remote » ou un mot de stade pour affiner. Les résultats viennent directement de la page de l'entreprise : ils sont à jour, et tu postules dans le logiciel de l'entreprise, pas via une copie.",
        },
        {
          type: "p",
          text: `C'est aussi là que regarde Otto : il lit les offres ouvertes sur les sites carrières des employeurs, liste celles des start-up sur sa [page d'offres en start-up](${SEO_PATHS.startupJobs}) par métier, ville et télétravail, et les classe selon ton CV. Un compte gratuit montre tes ${FREE_JOB_MATCHES} offres les plus proches, et ${PLANS.pro.name} les montre toutes. Avec ${PLANS.pro.name}, l'extension Chrome d'Otto remplit les formulaires de candidature Greenhouse, Lever, Ashby et Workday à partir de ton CV et de tes réponses enregistrées, et c'est toi qui cliques sur Envoyer. Vois les [tarifs](/pricing).`,
        },
        {
          type: "p",
          text: `Pour voir quelles entreprises ont des offres ouvertes, parcours les [pages entreprises](${SEO_PATHS.companies}) d'Otto : chacune liste ses offres actuelles, lues sur la page carrières de l'entreprise.`,
        },
      ],
    },
    {
      id: "yc-work-at-a-startup",
      title: "2. Work at a Startup, de YC",
      blocks: [
        {
          type: "p",
          text: `Y Combinator gère son propre site d'emploi pour les entreprises qu'il a financées. YC explique qu'on peut y postuler à des milliers d'offres avec un seul profil, et laisser les fondateurs te contacter ou parcourir les entreprises en toute discrétion ([Y Combinator](${YC_JOBS}), en anglais). Les métiers vont bien au-delà de la tech : design, produit, vente, marketing, support, opérations, recrutement et sciences.`,
        },
        {
          type: "p",
          text: `L'annuaire public des entreprises YC a aussi un filtre pour celles qui recrutent ([blog YC](${YC_DIRECTORY}), en anglais) : pratique pour trouver d'abord une entreprise, puis regarder ses offres.`,
        },
        {
          type: "p",
          text: `Pour savoir comment recrutent les entreprises YC et comment sortir du lot, lis [comment décrocher un poste dans une start-up YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
      ],
    },
    {
      id: "hacker-news-who-is-hiring",
      title: "3. Le fil « Who is hiring? » de Hacker News",
      blocks: [
        {
          type: "p",
          text: `Le premier jour ouvré de chaque mois, un compte nommé whoishiring publie un fil « Ask HN: Who is hiring? », et les entreprises y répondent avec un message chacune ([FAQ Hacker News](${HN_FAQ}), en anglais). Les règles demandent que seules les personnes de l'entreprise qui recrute publient, pas les cabinets de recrutement ni les sites d'emploi, et que chaque message précise le lieu, avec REMOTE ou ONSITE.`,
        },
        {
          type: "ul",
          items: [
            `Trouve le dernier fil sur le [profil whoishiring](${HN_WHOISHIRING}).`,
            "Utilise la recherche de ton navigateur (Ctrl+F ou Cmd+F) pour ton métier et pour REMOTE, France ou ta ville.",
            "Beaucoup de messages donnent l'adresse mail d'un fondateur ou d'un ingénieur. Écris-lui directement, brièvement, en mentionnant le fil.",
            `Hacker News affiche aussi des offres de start-up financées par YC sur sa [page jobs](${HN_JOBS}).`,
          ],
        },
      ],
    },
    {
      id: "investor-job-boards",
      title: "4. Les pages emploi des fonds d'investissement",
      blocks: [
        {
          type: "p",
          text: `Beaucoup de fonds de capital-risque gèrent une page emploi pour les entreprises de leur portefeuille. Celle d'Andreessen Horowitz, par exemple, liste les offres de ses participations ([offres a16z](${A16Z_JOBS}), en anglais). Cherche « [nom du fonds] jobs » ou « [nom du fonds] portfolio jobs » pour les fonds que tu connais ; beaucoup de fonds français ont aussi la leur.`,
        },
        {
          type: "p",
          text: "Ces pages ont un filtre intégré : tu sais déjà qui a financé l'entreprise. Il devient plus facile de deviner son stade et la date de sa dernière levée.",
        },
      ],
    },
    {
      id: "startup-job-boards",
      title: "5. Les sites d'emploi spécialisés start-up",
      blocks: [
        {
          type: "p",
          text: `Des sites centrés sur les start-up, comme [Welcome to the Jungle](${WTTJ}) en France, [Wellfound](${WELLFOUND}) (ex-AngelList Talent) et [Built In](${BUILT_IN}), réunissent les offres de nombreuses jeunes entreprises. Ils sont parfaits pour parcourir une ville ou un métier. Avant de postuler, ouvre la page carrières de l'entreprise pour vérifier que l'offre y figure toujours.`,
        },
      ],
    },
    {
      id: "follow-the-funding",
      title: "6. Suis les levées de fonds",
      blocks: [
        {
          type: "p",
          text: "Une start-up qui vient de lever des fonds recrute souvent dans la foulée, parfois avant même de publier ses offres. Deux façons de la repérer :",
        },
        {
          type: "ul",
          items: [
            "**L'actualité des levées :** les médias tech et les annonces des investisseurs nomment l'entreprise, le tour de table et les investisseurs. En France, la presse spécialisée relaie la plupart des levées.",
            `**Le Form D de la SEC (États-Unis) :** beaucoup d'entreprises américaines déposent un Form D dans les 15 jours suivant la première vente d'actions d'un tour privé, et ces déclarations sont publiques ([SEC](${SEC_FORM_D}), en anglais). Cherche le nom d'une entreprise dans [EDGAR](${SEC_EDGAR}) pour voir sa dernière déclaration. Toutes les levées n'y apparaissent pas.`,
          ],
        },
        {
          type: "p",
          text: `La page gratuite des [signaux d'embauche](${SEO_PATHS.hiringSignals}) d'Otto montre quelles entreprises ont publié des offres pour un métier ou une compétence ces dernières semaines, d'après leurs propres sites carrières.`,
        },
      ],
    },
    {
      id: "reach-people-directly",
      title: "7. Contacte directement fondateurs et premiers salariés",
      blocks: [
        {
          type: "p",
          text: `Dans une petite start-up, la personne qui lit les candidatures est souvent un fondateur. Harj Taggar, de YC, décrit le réseau personnel comme de loin la source la plus importante pour les premières embauches d'une start-up ([Y Combinator](${YC_FIRST_ENGINEER}), en anglais). Un réseau ne s'invente pas, mais on peut y entrer : un message court et précis à un fondateur à propos de son produit t'y fait entrer.`,
        },
        {
          type: "example",
          title: "Un message à une fondatrice",
          context: "Exemple inventé ; envoyé après avoir utilisé le produit",
          text: "Bonjour Maya, j'utilise Ledgerly depuis deux mois pour les factures de notre boulangerie, et la synchronisation bancaire est la plus simple que j'aie essayée. Je suis responsable customer success, avec quatre ans dans une entreprise de paiement, et j'ai vu que vous recrutez votre premier poste support. Seriez-vous d'accord pour un appel de 15 minutes ? Merci, Jordan",
          why: "Il prouve un vrai intérêt pour le produit, donne un fait utile sur l'expéditeur et demande peu.",
        },
      ],
    },
    {
      id: "filter-by-stage",
      title: "Filtre par stade avant de postuler",
      blocks: [
        {
          type: "p",
          text: "« Start-up » désigne aussi bien une entreprise de trois personnes qu'une autre sur le point d'entrer en Bourse. Décide quel stade te convient, puis vérifie-le avant de passer du temps sur une candidature.",
        },
        {
          type: "table",
          caption: "Les stades d'une start-up, en mots simples",
          head: ["Stade", "À quoi ça ressemble en général", "Bon choix si tu veux"],
          rows: [
            [
              "Pre-seed et seed (amorçage)",
              "Les fondateurs et une petite équipe, un produit qui bouge encore, l'argent des premiers investisseurs",
              "Le rôle le plus large et le plus de risque",
            ],
            [
              "Série A",
              "Un produit que des clients paient, les premières vraies équipes en construction",
              "La responsabilité d'un domaine, avec un peu plus de stabilité",
            ],
            [
              "Série B et au-delà",
              "Une croissance rapide, plus de managers et de process, des équipes plus grandes",
              "Le rythme start-up avec des rôles et des salaires plus clairs",
            ],
          ],
        },
        {
          type: "p",
          text: "Tu trouveras le stade dans l'actualité des levées, sur les pages emploi des fonds, dans les annonces de l'entreprise ou en demandant. La taille des tours varie énormément : prends ces étiquettes comme un repère approximatif.",
        },
      ],
    },
    {
      id: "judge-the-startup",
      title: "Juger une start-up en dix minutes",
      blocks: [
        {
          type: "ul",
          items: [
            "**Le produit existe-t-il ?** Inscris-toi ou regarde une démo. Quelqu'un l'utilise-t-il ?",
            "**Qui l'a financée, et quand ?** Une levée récente auprès d'investisseurs connus est meilleur signe qu'une levée vieille de trois ans.",
            "**L'équipe grandit-elle ?** Regarde les salariés sur LinkedIn et depuis combien de temps ils sont là.",
            "**Qui sont les fondateurs ?** Ont-ils déjà travaillé sur ce problème ?",
            "**L'offre est-elle précise ?** Un premier projet clair vaut mieux qu'une liste de toutes les compétences imaginables.",
          ],
        },
        {
          type: "p",
          text: `Une fois en entretien, sers-toi de nos [questions à poser à une start-up avant de la rejoindre](${blogPath("questions-to-ask-a-startup-before-joining")}). Tu hésites encore entre start-up et grand groupe ? Lis [start-up ou grande entreprise](${blogPath("startup-vs-big-company")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Où les start-up publient-elles leurs offres ?",
      answer:
        "Surtout sur leur propre page carrières, qui tourne en général sur un logiciel de recrutement comme Ashby, Greenhouse ou Lever. Beaucoup publient aussi sur Work at a Startup (si YC les a financées), dans le fil « Who is hiring? » de Hacker News, sur les pages emploi de leurs investisseurs et sur des sites spécialisés comme Welcome to the Jungle.",
    },
    {
      question: "Comment trouver des offres en start-up en télétravail ?",
      answer:
        "Ajoute « remote » à une recherche site: sur jobs.ashbyhq.com, job-boards.greenhouse.io ou jobs.lever.co, cherche REMOTE dans le fil Hacker News et parcours la section télétravail du site d'emploi de YC. Vérifie si le télétravail est limité à un seul pays.",
    },
    {
      question: "Les offres des start-up sont-elles publiées sur LinkedIn ?",
      answer:
        "Certaines, oui, mais beaucoup de jeunes start-up publient seulement sur leur page carrières ou dans le réseau des fondateurs. Chercher directement dans leur logiciel de recrutement fait apparaître des offres qui n'arrivent jamais sur LinkedIn.",
    },
    {
      question: "Comment savoir à quel stade en est une start-up ?",
      answer:
        "Cherche sa dernière levée dans la presse ou dans les annonces de l'entreprise, regarde qui la finance sur les pages emploi des fonds, cherche un Form D dans EDGAR s'il s'agit d'une entreprise américaine, ou pose directement la question au recruteur.",
    },
    {
      question: "Puis-je écrire directement au fondateur d'une start-up ?",
      answer:
        "Oui, si c'est court et précis. Dis ce que tu aimes dans le produit, donne un fait qui montre que tu peux aider, et demande peu. Les messages courts reçoivent plus facilement une réponse.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "scamCheck"],
  related: [
    "how-to-get-a-job-at-a-yc-startup",
    "questions-to-ask-a-startup-before-joining",
    "startup-vs-big-company",
  ],
};

export default article;
