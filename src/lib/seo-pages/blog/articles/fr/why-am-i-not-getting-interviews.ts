import { FREE_JOB_MATCHES, PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const GREENHOUSE_FILTER =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const WORKDAY_HIREDSCORE =
  "https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html";
const ASHBY_AI_REVIEW = "https://docs.ashbyhq.com/ai-assisted-application-review";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const WORKDAY_KNOCKOUT =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";
const GREENHOUSE_AFTER_APPLY =
  "https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job";

const article: BlogArticle = {
  slug: "why-am-i-not-getting-interviews",
  title: "Pas d'entretien ? Le diagnostic de ton CV en 10 minutes",
  crumb: "Pas d'entretien",
  description:
    "Aucun entretien ? Fais quatre tests gratuits en 10 minutes : ton CV est-il lisible, tes lignes montrent-elles des résultats, vises-tu la bonne offre ?",
  topic: "Recherche d'emploi",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Quand les candidatures partent et que rien ne revient, la cause est en général l'une de ces quatre : le logiciel ne lit pas ton fichier, tes lignes ne montrent pas de résultats, ton CV ne montre pas les indispensables de l'offre, ou tu vises le mauvais niveau. Tu peux tester les quatre en une dizaine de minutes, gratuitement.",
  top: {
    kind: "checklist",
    title: "Le diagnostic en 10 minutes",
    intro:
      "Choisis une offre qui t'intéresse vraiment et fais ces quatre tests dans l'ordre. Arrête-toi au premier qui échoue, corrige, puis passe au suivant.",
    items: [
      "Le logiciel lit-il ton fichier ? Importe-le dans le vérificateur de CV gratuit et compare le texte extrait avec ce que tu as écrit. (2 minutes)",
      "Tes lignes montrent-elles des résultats ? Colle-les dans le vérificateur de lignes de CV gratuit et réécris celles qu'il signale. (3 minutes)",
      "Ton CV montre-t-il les indispensables de l'offre ? Colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre et lis les compétences manquantes. (3 minutes)",
      "Vises-tu le bon niveau ? Colle l'offre dans l'analyseur d'offres gratuit pour voir ce que demandent les offres similaires. (2 minutes)",
    ],
  },
  sections: [
    {
      id: "start-with-your-numbers",
      title: "Commence par tes chiffres",
      blocks: [
        {
          type: "p",
          text: "Avant de changer quoi que ce soit, compte deux choses sur le dernier mois : combien de candidatures tu as envoyées, et combien ont reçu une réponse d'une personne (un e-mail de recruteur, un appel de présélection, une invitation à un entretien). Les e-mails automatiques « nous avons bien reçu votre candidature » ne comptent pas. Le schéma te dit où regarder en premier.",
        },
        {
          type: "table",
          caption: "Ce que ton schéma indique en général",
          head: ["Ce que tu constates", "Cause probable", "Commence par"],
          rows: [
            [
              "Aucune réponse, quel que soit le type de poste",
              "Le fichier, les lignes ou l'adéquation à l'offre",
              "Tests 1, 2 et 3",
            ],
            [
              "Des refus en quelques minutes ou quelques heures",
              "Une réponse au formulaire de candidature, pas ton CV",
              "Les réponses au formulaire, test 3",
            ],
            [
              "Des appels de recruteurs, mais pas d'entretien ensuite",
              "Le niveau, le salaire ou ta façon de raconter ton parcours",
              "Test 4, puis ton pitch",
            ],
            [
              "Des réponses pour un seul type de poste",
              "Ton profil y correspond mieux",
              "Postule davantage à ce type de poste",
            ],
          ],
        },
        {
          type: "p",
          text: `Une chose de plus à écarter : certaines annonces ne sont pas de vrais postes ouverts. Si l'essentiel de ton silence vient de quelques entreprises qui semblent publier la même offre encore et encore, lis [comment repérer une offre fantôme](${blogPath("is-it-a-ghost-job")}).`,
        },
      ],
    },
    {
      id: "check-1-reading",
      title: "Test 1 : le logiciel lit-il ton fichier ?",
      blocks: [
        {
          type: "p",
          text: "Les logiciels de recrutement (ATS) copient le texte de ton fichier dans leurs propres champs, et les recruteurs font ensuite leurs recherches dans ce texte. Si la copie sort en désordre, un recruteur qui cherche tes compétences risque de ne jamais te voir. Les éditeurs le disent ouvertement :",
        },
        {
          type: "ul",
          items: [
            `**Greenhouse** ne lit pas les CV de plus de 2,5 Mo, et les colonnes, les tableaux et les coordonnées placées dans un en-tête, un pied de page ou une zone de texte le perturbent ([centre d'aide Greenhouse](${GREENHOUSE_PARSE}), en anglais).`,
            `**Lever** ne lit pas les images, ni sans doute un fichier dont tu ne peux pas surligner le texte ([centre d'aide Lever](${LEVER_PARSING}), en anglais).`,
            `**Workday** indique que ce qu'il lit dépend de la mise en page et de l'ordre des mots, et que les fichiers sans images fonctionnent le mieux ([documentation Workday](${WORKDAY_PARSING}), en anglais).`,
          ],
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Importe ton CV dans le vérificateur de CV gratuit. Vérifie que ton nom, ton e-mail et ton téléphone sortent en haut, et que chaque intitulé de poste reste à côté de son entreprise et de ses dates. Si deux colonnes se mélangent, c'est ta première correction.",
        },
        {
          type: "p",
          text: "Les corrections habituelles : une seule colonne, les coordonnées dans le corps du document plutôt que dans l'en-tête, pas de texte dans des images, et un PDF exporté depuis un traitement de texte plutôt qu'un scan.",
        },
      ],
    },
    {
      id: "check-2-lines",
      title: "Test 2 : tes lignes montrent-elles des résultats ?",
      blocks: [
        {
          type: "p",
          text: "Une fois ton CV ouvert, chaque ligne a quelques secondes pour dire ce que tu as fait et ce que ça a donné. Les lignes qui listent seulement des missions (« Chargé des e-mails clients ») ressemblent à celles de tout le monde.",
        },
        {
          type: "example",
          title: "Avant, après",
          context: "Une ligne de support client inventée",
          text: "Avant : Chargé de répondre aux tickets clients. Après : Réponse à environ 60 tickets par jour par e-mail et chat, et rédaction de 12 articles d'aide qui ont réduit les questions répétées sur la facturation.",
          why: "La deuxième version commence par l'action, donne l'échelle et finit sur un résultat qui intéresse un manager.",
        },
        {
          type: "p",
          text: `Le [vérificateur de lignes de CV](${SEO_PATHS.bulletChecker}) gratuit signale les lignes qui commencent faiblement, oublient un résultat ou s'appuient sur des formules toutes faites. Pour un modèle simple de réécriture, vois [la formule XYZ avec 30 exemples](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "check-3-must-haves",
      title: "Test 3 : ton CV montre-t-il les indispensables de l'offre ?",
      blocks: [
        {
          type: "p",
          text: "La plupart des offres contiennent trois à six vraies exigences cachées parmi les « plus ». Les logiciels de recrutement ont tendance à les vérifier une par une :",
        },
        {
          type: "ul",
          items: [
            `Dans le filtre par mots-clés de Greenhouse, un mot de ta candidature ne compte que s'il correspond exactement au mot cherché par le recruteur ([centre d'aide Greenhouse](${GREENHOUSE_FILTER}), en anglais).`,
            `Quand un employeur active la nouvelle notation de Workday HiredScore, elle compare chaque qualification listée à ton CV, une par une ([notes de version Workday](${WORKDAY_HIREDSCORE}), en anglais).`,
            `Avec la revue par IA activée, Ashby marque chaque critère de l'équipe comme rempli, non rempli ou indéterminé ([documentation Ashby](${ASHBY_AI_REVIEW}), en anglais).`,
          ],
        },
        {
          type: "p",
          text: "Chaque indispensable que tu remplis vraiment a donc besoin d'une ligne qui le prouve, avec les mots de l'offre. Si l'offre dit « gestion des parties prenantes » et que ton CV dit « travail avec d'autres équipes », une recherche sur l'expression de l'offre ne te trouvera pas.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre. Il liste les compétences citées dans l'offre et celles que ton CV montre : tu vois les manques sur un seul écran.",
        },
        {
          type: "note",
          text: `**Vérifie aussi tes réponses au formulaire.** Beaucoup de logiciels permettent aux employeurs de rejeter automatiquement une candidature selon la réponse à des questions oui/non, comme l'autorisation de travail ou un diplôme obligatoire ([Greenhouse](${GREENHOUSE_AUTO_REJECT}), [Workday](${WORKDAY_KNOCKOUT}), en anglais). Si tu es refusé en quelques heures, c'est souvent une réponse au formulaire, pas ton CV. Réponds honnêtement, et toujours de la même façon. Plus de détails dans [refusé quelques minutes après avoir postulé](${blogPath("instant-rejection-knockout-questions")}).`,
        },
        {
          type: "p",
          text: `Pour la façon dont le tri par IA lit les exigences, vois [comment écrire un CV pour le tri par IA](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "check-4-level",
      title: "Test 4 : vises-tu le bon niveau ?",
      blocks: [
        {
          type: "p",
          text: "Un bon CV ne reçoit toujours aucune réponse s'il vise le mauvais niveau : des postes seniors avec deux ans d'expérience, ou des postes débutants qui attendent en silence cinq ans. Repère dans l'offre le nombre d'années minimum et les outils cités, puis compare-la à des offres similaires.",
        },
        {
          type: "p",
          text: `L'[analyseur d'offres](${SEO_PATHS.jobPostChecker}) gratuit montre combien d'années demandent les offres ouvertes similaires, au même niveau, et quelles compétences elles citent. Si cette offre demande bien plus que les autres, c'est peut-être trop ambitieux. Si tu es pile dans la moyenne, le problème vient plus probablement de l'un des trois premiers tests. Les postes débutants sont un cas à part ; vois [les postes débutants qui exigent de l'expérience](${blogPath("entry-level-jobs-requiring-experience")}).`,
        },
      ],
    },
    {
      id: "fewer-better-matched-jobs",
      title: "Postule moins, mais mieux",
      blocks: [
        {
          type: "p",
          text: `Envoyer plus de candidatures règle rarement un problème d'adéquation : ça le répète. Le conseil d'Indeed face au silence après une candidature : se concentrer sur moins de postes, mieux choisis, dont tu remplis l'essentiel des critères ([Indeed](${INDEED_GHOST_JOBS}), en anglais).`,
        },
        {
          type: "p",
          text: `Otto lit les offres ouvertes sur les sites carrières des employeurs et les classe par rapport à ton CV. Un compte gratuit montre tes ${FREE_JOB_MATCHES} offres les plus proches ; ${PLANS.pro.name} les montre toutes. Avec ${PLANS.pro.name}, l'extension Chrome d'Otto remplit aussi les formulaires de candidature Greenhouse, Lever, Ashby et Workday à partir de ton CV et de tes réponses enregistrées, et c'est toi qui vérifies chaque réponse et cliques sur Envoyer. Vois les [tarifs](/pricing) pour le détail de chaque offre.`,
        },
      ],
    },
    {
      id: "apply-early",
      title: "Postule tant que l'offre est récente",
      blocks: [
        {
          type: "p",
          text: `Selon Greenhouse, la plupart des recruteurs examinent les candidatures dans l'ordre d'arrivée ([blog Greenhouse](${GREENHOUSE_AFTER_APPLY}), en anglais). Une offre de cette semaine vaut mieux qu'une offre d'il y a deux mois, même si l'ancienne est toujours ouverte. Plus de détails dans notre [guide Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "add-a-person",
      title: "Ajoute une personne à ta candidature",
      blocks: [
        {
          type: "p",
          text: "Ton CV n'a pas à voyager seul. Après avoir postulé, trouve le recruteur ou le manager de l'équipe et envoie-lui un court message. Une recommandation de quelqu'un dans l'entreprise, même rencontré une seule fois, met un nom à côté de ta candidature.",
        },
        {
          type: "example",
          title: "Un message au manager",
          context: "Exemple inventé, envoyé un ou deux jours après la candidature",
          text: "Bonjour Dana, je viens de postuler au poste de Data Analyst dans votre équipe. Depuis deux ans, je construis les rapports de ventes hebdomadaires d'une enseigne régionale avec SQL et Looker, ce qui semble proche de ce que décrit l'offre. Si cela vous est utile, je peux vous montrer un exemple de tableau de bord. Merci, Sam",
          why: "Il nomme le poste, donne une preuve qui colle à l'offre et propose quelque chose d'utile sans demander d'appel.",
        },
        {
          type: "p",
          text: `Si une ou deux semaines passent sans réponse, utilise l'un de ces [modèles de mail de relance](${blogPath("follow-up-email-after-applying")}).`,
        },
      ],
    },
    {
      id: "track-and-adjust",
      title: "Suis tes candidatures et change une chose par semaine",
      blocks: [
        {
          type: "p",
          text: `Garde toutes tes candidatures dans une seule liste, avec la date, le lien de l'offre, la version de ton CV et la réponse éventuelle. Chaque semaine, change une seule chose (le fichier, tes premières lignes, le type de poste) et regarde si les réponses bougent. Si tu changes tout d'un coup, tu ne sauras pas ce qui a marché. Un [modèle gratuit de suivi des candidatures](${blogPath("job-application-tracker-google-sheets")}) dans Google Sheets suffit pour commencer.`,
        },
        {
          type: "p",
          text: `Le [suivi des candidatures](${SEO_PATHS.applicationTracker}) d'Otto suit ${TRACKER_LIMITS.free} candidature avec un rappel de relance sur un compte gratuit. ${PLANS.pro.name} en suit jusqu'à ${TRACKER_LIMITS.pro.toLocaleString("fr")} et met à jour leur statut à partir de tes e-mails de recrutement.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Pourquoi je n'ai pas d'entretien pour des postes qui me correspondent ?",
      answer:
        "Avoir le profil et le montrer, ce n'est pas pareil. Les manques habituels : le logiciel lit mal ton fichier, ton CV décrit la compétence avec d'autres mots que l'offre, ou une réponse au formulaire t'a écarté avant que quiconque lise ton CV. Fais les quatre tests ci-dessus sur une offre qui te correspond vraiment.",
    },
    {
      question: "À partir de combien de candidatures sans réponse faut-il s'inquiéter ?",
      answer:
        "Il n'y a pas de chiffre officiel. Si quelques semaines de candidatures régulières et bien ciblées n'apportent aucune réponse d'une personne, pars du principe qu'un des quatre tests coince et vérifie-le avant d'en envoyer d'autres.",
    },
    {
      question: "Les logiciels de recrutement rejettent-ils les CV automatiquement ?",
      answer: `Surtout via les réponses au formulaire : les employeurs peuvent poser des questions éliminatoires qui rejettent automatiquement certaines réponses. Le CV lui-même est en général stocké et consultable, et certains logiciels ajoutent des notes par IA pour les recruteurs. Vois [notre guide sur les ATS](${blogPath("how-to-get-past-ats")}) pour ce que dit la documentation de chaque éditeur.`,
    },
    {
      question: "Postuler tôt change-t-il vraiment quelque chose ?",
      answer:
        "Ça peut. Selon Greenhouse, la plupart des recruteurs examinent les candidatures dans l'ordre d'arrivée : postuler dans les premiers jours te donne plus de chances d'être lu avant que la présélection soit pleine.",
    },
    {
      question: "C'est mon CV ou le marché de l'emploi ?",
      answer:
        "Ça peut être les deux, mais tu ne peux changer que l'un des deux. Si ton fichier se lit bien, que tes lignes montrent des résultats et que ton CV couvre les indispensables, le reste est une question de cible et de timing : moins d'offres, mieux choisies, plus tôt, avec une personne dans la boucle.",
    },
  ],
  tools: ["resumeChecker", "bulletChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "how-to-get-past-ats",
    "resume-for-ai-screening",
  ],
};

export default article;
