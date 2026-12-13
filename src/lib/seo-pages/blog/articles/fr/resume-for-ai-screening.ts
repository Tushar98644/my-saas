import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const WORKDAY_HIREDSCORE =
  "https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html";
const GREENHOUSE_TALENT_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const ASHBY_AI_REVIEW = "https://docs.ashbyhq.com/ai-assisted-application-review";
const WORKABLE_AGENT =
  "https://help.workable.com/hc/en-us/articles/38381544828695-Using-the-Workable-Agent";
const SAP_SUCCESSFACTORS_AI =
  "https://learning.sap.com/courses/sap-successfactors-recruiting-recruiter-experience-academy/using-ai-in-sap-successfactors-recruiting_fe692003-a8d0-4160-81fa-687a6a82b3a8";
const TEAMTAILOR_COPILOT =
  "https://support.teamtailor.com/en/articles/10209597-co-pilot-candidate-screening";
const GREENHOUSE_TALENT_FILTERING =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const TALEO_KEYWORDS =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const WORKDAY_SKILLS_FIELD =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const SMARTRECRUITERS_WINSTON =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/introducing-winston-match_f55ee6b8-e404-4ef4-87fa-056cab22f2ef";
const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";

const article: BlogArticle = {
  slug: "resume-for-ai-screening",
  title: "CV et tri par IA : comment l'écrire en 2026",
  crumb: "CV et tri par IA",
  description:
    "Ce que le tri des CV par IA vérifie vraiment dans Workday, Greenhouse, Ashby et d'autres, d'après leur documentation, et comment prouver chaque exigence.",
  topic: "CV",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Dans les vrais logiciels de recrutement, le tri par IA fait surtout une chose : il compare ton CV aux exigences de l'offre, une par une, et montre le résultat au recruteur. Le CV qui s'en sort bien est donc celui qui a une ligne claire et vraie pour chaque exigence indispensable, avec les mots de l'offre.",
  top: {
    kind: "template",
    title: "La carte des indispensables",
    intro:
      "Remplis un bloc comme celui-ci pour chaque exigence indispensable de l'offre, en général trois à six. Une exigence sans ligne de preuve est un manque à combler, ou à assumer honnêtement.",
    parts: [
      {
        label: "Exigence",
        hint: "Copiée de l'offre, mot pour mot",
        text: "[l'exigence telle que l'offre la formule, par exemple « 3 ans d'expérience minimum en SQL » ou « expérience de la gestion de prestataires »]",
      },
      {
        label: "Ligne de preuve",
        hint: "La ligne du CV qui le montre",
        text: "[verbe d'action] [ce que tu en as fait] [pour qui ou à quelle échelle], [le résultat], avec [le mot de l'offre pour la compétence]",
      },
      {
        label: "Où elle se trouve",
        hint: "Pour qu'on la trouve vite",
        text: "[intitulé du poste, entreprise et dates, ou le projet concerné]",
      },
      {
        label: "Manque",
        hint: "Seulement s'il n'y a pas de ligne de preuve",
        text: "[un vrai exemple oublié que tu peux ajouter, ou : pas encore, donc apprends-le ou passe ton tour sur cette offre]",
      },
    ],
  },
  sections: [
    {
      id: "what-ai-screening-means",
      title: "Ce que « tri par IA » veut dire dans les vrais logiciels",
      blocks: [
        {
          type: "p",
          text: "Les articles sur le tri par IA restent souvent vagues. Les éditeurs de logiciels sont plus précis. Voici ce que leur propre documentation dit de leur IA :",
        },
        {
          type: "table",
          caption: "Les fonctions de tri par IA, d'après la documentation de chaque éditeur",
          head: ["Produit", "Ce que fait l'IA", "Source (en anglais)"],
          rows: [
            [
              "Workday HiredScore",
              "Si l'employeur active la nouvelle notation, compare chaque qualification listée à ton CV ; remplir toutes les qualifications de base donne un A ou un B.",
              `[Workday](${WORKDAY_HIREDSCORE})`,
            ],
            [
              "Greenhouse Talent Matching",
              "Classe chaque candidat de Strong match à Limited match. Greenhouse dit que l'outil ne fait jamais avancer ni ne rejette personne de lui-même.",
              `[Greenhouse](${GREENHOUSE_TALENT_MATCHING})`,
            ],
            [
              "Ashby AI review",
              "Marque chaque critère de l'équipe comme rempli, non rempli ou indéterminé ; les recruteurs peuvent trier selon la part de critères remplis.",
              `[Ashby](${ASHBY_AI_REVIEW})`,
            ],
            [
              "Workable Agent",
              "Te note selon les exigences de l'équipe, les indispensables comptant double. Marque une exigence Unknown quand ton CV n'en dit pas assez.",
              `[Workable](${WORKABLE_AGENT})`,
            ],
            [
              "SAP SuccessFactors",
              "Extrait les compétences de ton CV et les classe en correspondances exactes et compétences manquantes.",
              `[SAP Learning](${SAP_SUCCESSFACTORS_AI})`,
            ],
            [
              "Teamtailor Co-pilot",
              "Te compare aux critères rédigés par l'équipe : rempli, non rempli, ou un tiret quand il y a trop peu d'éléments.",
              `[Teamtailor](${TEAMTAILOR_COPILOT})`,
            ],
          ],
        },
        {
          type: "p",
          text: "Deux points ressortent. D'abord, la plupart de ces fonctions sont activées au choix de l'employeur : deux entreprises sur le même logiciel peuvent trier différemment. Ensuite, elles vérifient les exigences une par une et marquent ce qu'elles ne trouvent pas comme manquant ou inconnu.",
        },
      ],
    },
    {
      id: "one-line-per-requirement",
      title: "Une ligne pour chaque indispensable",
      blocks: [
        {
          type: "p",
          text: "Si l'IA vérifie « expérience de la gestion de prestataires » comme un critère, elle cherche une preuve de exactement cela. Un CV qui ne parle de prestataires qu'au milieu d'un long paragraphe sur les opérations peut ressortir en « inconnu ». Utilise la carte ci-dessus : une exigence, une ligne de preuve.",
        },
        {
          type: "example",
          title: "Une exigence, une ligne",
          context:
            "Exemple inventé : une offre demande une « expérience de la gestion de prestataires »",
          text: "Gestion de 6 prestataires de nettoyage et de sécurité sur 3 sites, renégociation de 2 contrats et baisse du budget des services généraux de 40 000 € par an.",
          why: "Elle reprend l'expression de l'offre (« gestion de prestataires »), donne l'échelle et finit sur un résultat : une personne comme une IA peut la relier à l'exigence en une lecture.",
        },
        {
          type: "p",
          text: `Pour un modèle simple de ligne de ce genre, vois la [formule XYZ pour le CV](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "exact-words",
      title: "Les mots exacts comptent toujours",
      blocks: [
        {
          type: "p",
          text: `Les notes de l'IA s'ajoutent à la simple recherche par mots-clés, elles ne la remplacent pas. Le filtre par mots-clés de Greenhouse ne compte un mot que s'il correspond exactement au mot cherché par le recruteur ([Greenhouse](${GREENHOUSE_TALENT_FILTERING}), en anglais), et Taleo cherche les mots exacts sauf si le recruteur active les termes associés ([Oracle](${TALEO_KEYWORDS}), en anglais).`,
        },
        {
          type: "p",
          text: "Écris donc la compétence comme l'offre l'écrit. Si l'offre dit « Google Analytics 4 » et que tu as écrit « GA », reprends la version de l'offre, au moins une fois.",
        },
      ],
    },
    {
      id: "skills-list-is-not-proof",
      title: "Une liste de compétences n'est pas une preuve",
      blocks: [
        {
          type: "p",
          text: `Un bloc de 30 compétences en bas de page aide un peu la recherche par mots-clés et très peu la note de l'IA. Le lecteur de CV de Workday ne remplit jamais le champ Compétences à partir de ton CV ([Workday](${WORKDAY_SKILLS_FIELD}), en anglais), et Winston, chez SmartRecruiters, déduit tes compétences de tes intitulés de poste ([SAP Learning](${SMARTRECRUITERS_WINSTON}), en anglais).`,
        },
        {
          type: "p",
          text: "Garde une courte rubrique compétences si tu veux, mais place chaque compétence importante dans une ligne qui te montre en train de l'utiliser. Tes intitulés de poste comptent aussi : si le tien était original, ajoute le nom courant entre parenthèses, comme « Customer Hero (chargé de support client) ».",
        },
      ],
    },
    {
      id: "no-stuffing",
      title: "Pas de bourrage de mots-clés, pas de texte blanc",
      blocks: [
        {
          type: "p",
          text: `Cacher l'offre en texte blanc ou répéter un mot-clé dix fois, c'est une vieille astuce qui se retourne contre toi. Le logiciel de recrutement (ATS) copie le texte de ton fichier, caché ou non : le recruteur peut finir par lire ton bloc caché en clair. Importe ton fichier dans le [vérificateur de CV](${SEO_PATHS.resumeChecker}) gratuit pour voir exactement ce que le logiciel en extrait.`,
        },
        {
          type: "p",
          text: "Le bourrage échoue aussi face à l'IA : un critère comme « expérience de la gestion de prestataires » demande une preuve, et une expression répétée n'en est pas une.",
        },
      ],
    },
    {
      id: "used-ai-to-write-it",
      title: "Les recruteurs voient-ils que tu as utilisé l'IA ?",
      blocks: [
        {
          type: "p",
          text: `Il n'existe pas de détecteur fiable, et aucun des éditeurs ci-dessus ne dit que son tri le cherche. Les vrais risques sont plus simples : des lignes qui ressemblent à celles de tout le monde, et des affirmations que tu ne sais pas expliquer en entretien. Si un outil d'IA a écrit une ligne, vérifie qu'elle est vraie, que tu peux en parler deux minutes et qu'elle te ressemble. Pour des prompts qui restent honnêtes, vois [comment adapter son CV avec ChatGPT](${blogPath("tailor-resume-with-chatgpt")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Colle ton CV dans le test gratuit « Ton CV sonne-t-il IA ? » pour voir quelles lignes ressemblent à un texte d'IA générique, et comment les rendre plus personnelles.",
        },
      ],
    },
    {
      id: "layout",
      title: "La mise en page compte encore",
      blocks: [
        {
          type: "p",
          text: `L'IA ne peut noter que ce que le logiciel a pu lire. Greenhouse indique que les colonnes, les tableaux et les coordonnées placées dans un en-tête, un pied de page ou une zone de texte perturbent son lecteur de CV ([Greenhouse](${GREENHOUSE_PARSE}), en anglais), et Lever ne lit pas les images ([Lever](${LEVER_PARSING}), en anglais). Un fichier à une colonne avec du vrai texte reste le choix sûr. Plus de détails dans [les ATS lisent-ils les PDF, les CV Canva ou à deux colonnes ?](${blogPath("can-ats-read-pdf")}).`,
        },
        {
          type: "p",
          text: `Pour ce que documente chaque logiciel de recrutement, vois notre [page sur les logiciels de recrutement](${SEO_PATHS.ats}), à commencer par [Workday](${atsPath("workday")}) et [Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "check-it",
      title: "Compare-le à l'offre avant de postuler",
      blocks: [
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre. Il liste les compétences citées dans l'offre et celles que ton CV montre, ce qui remplit l'essentiel de ta carte des indispensables.",
        },
        {
          type: "p",
          text: `Lis ensuite [notre guide sur les ATS](${blogPath("how-to-get-past-ats")}) pour les étapes du tri qui n'ont rien à voir avec l'IA, comme les questions éliminatoires du formulaire.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "L'IA lit-elle les CV aujourd'hui ?",
      answer:
        "Dans beaucoup de logiciels, oui, mais en général seulement si l'employeur l'active. Workday HiredScore, Greenhouse, Ashby, Workable, SAP et Teamtailor documentent tous des fonctions d'IA qui comparent ton CV aux exigences de l'offre et montrent le résultat au recruteur.",
    },
    {
      question: "Le tri par IA peut-il me rejeter automatiquement ?",
      answer:
        "Les éditeurs décrivent surtout l'IA comme un outil qui note ou étiquette pour le recruteur. Greenhouse dit que son Talent Matching ne fait jamais avancer ni ne rejette personne de lui-même. Les rejets automatiques sont surtout documentés pour les réponses au formulaire, comme les questions éliminatoires.",
    },
    {
      question: "Quels mots-clés utiliser pour le tri par IA ?",
      answer:
        "Ceux de l'offre, pour les compétences que tu as vraiment, écrits comme l'offre les écrit. Place chacun dans une ligne qui te montre en train de l'utiliser, pas seulement dans une liste de compétences.",
    },
    {
      question: "Faut-il un CV différent pour chaque offre ?",
      answer:
        "Il faut une version différente des premières lignes et de la formulation de tes indispensables. Ton parcours reste le même ; les lignes que tu mets en avant et les mots que tu choisis doivent suivre l'offre.",
    },
    {
      question: "Puis-je utiliser ChatGPT pour écrire mon CV ?",
      answer:
        "Oui, comme brouillon. Vérifie que chaque ligne est vraie, que tu sais l'expliquer en entretien et qu'elle ne sonne pas comme un texte d'IA générique. Une ligne que tu ne peux pas défendre fait plus de tort qu'une ligne simple.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "aiResumeCheck"],
  related: ["tailor-resume-with-chatgpt", "how-to-get-past-ats", "xyz-resume-formula"],
};

export default article;
