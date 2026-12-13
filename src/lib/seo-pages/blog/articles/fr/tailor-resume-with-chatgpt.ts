import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const OPENAI_DATA_CONTROLS = "https://help.openai.com/en/articles/7730893-data-controls-faq";
const GREENHOUSE_FILTER =
  "https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const AIMYTOOL = "https://aimytool.com/";

const article: BlogArticle = {
  slug: "tailor-resume-with-chatgpt",
  title: "Adapter son CV à une offre avec ChatGPT, sans mentir",
  crumb: "Adapter son CV avec ChatGPT",
  description:
    "Trois prompts à copier pour adapter ton CV à une offre d'emploi avec ChatGPT, Claude ou Gemini, sans chiffres inventés, et comment vérifier le résultat.",
  topic: "CV",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Demande à ChatGPT d'« adapter mon CV à cette offre » et il le fera, souvent en inventant un outil que tu n'as jamais utilisé ou un chiffre que tu ne sauras pas expliquer. Découpe la tâche en trois prompts plus petits : il fera la partie utile, reprendre les mots de l'offre pour ce que tu as vraiment fait, et laissera le reste tranquille.",
  top: {
    kind: "template",
    title: "Trois prompts, dans l'ordre",
    intro:
      "Utilise-les dans une seule conversation pour que chaque étape voie la précédente. Ils marchent dans ChatGPT, Claude ou Gemini. Remplis les crochets.",
    parts: [
      {
        label: "Prompt 1",
        hint: "Lister les indispensables",
        text: "Voici une offre d'emploi. Liste ses exigences en deux groupes : les indispensables (tout ce qui est présenté comme requis, minimum ou essentiel) et les « plus ». Reprends les mots exacts de l'offre pour chaque compétence, outil et certification. N'ajoute rien que l'offre ne dit pas. [colle l'offre]",
      },
      {
        label: "Prompt 2",
        hint: "Relier chacun à une vraie ligne",
        text: "Voici mon CV. Pour chaque indispensable de ta liste, cite mot pour mot la ligne de mon CV qui le montre. Si aucune ligne ne le montre, écris MANQUE. Ne réécris rien pour l'instant, et ne devine pas une expérience que je n'ai pas mentionnée. [colle ton CV, sans tes coordonnées]",
      },
      {
        label: "Prompt 3",
        hint: "Réécrire seulement les lignes trouvées",
        text: "Réécris uniquement les lignes que tu as citées, pour que chacune utilise le mot exact de l'offre pour la compétence qu'elle montre. Garde chaque chiffre, outil, employeur et date exactement comme je les ai écrits. N'ajoute aucun fait, chiffre ou outil. Si une ligne ne peut pas reprendre le mot de l'offre sans mentir, laisse-la telle quelle et dis-moi pourquoi. Montre chaque ligne avant et après.",
      },
    ],
  },
  sections: [
    {
      id: "why-three-prompts",
      title: "Pourquoi trois prompts valent mieux qu'un",
      blocks: [
        {
          type: "p",
          text: "Un seul gros prompt « adapte mon CV » demande à l'IA trois tâches à la fois : lire l'offre, juger ton profil et écrire. Elle comble les vides entre les trois avec des suppositions. Découper permet de vérifier chaque étape :",
        },
        {
          type: "ul",
          items: [
            "**Le prompt 1** te donne les indispensables de l'offre avec ses propres mots. Tu utiliseras cette liste deux fois : pour relier, puis pour vérifier.",
            "**Le prompt 2** te montre, ligne par ligne, ce que ton CV prouve déjà, et où sont les MANQUES. Un MANQUE est une information, pas un problème à maquiller.",
            "**Le prompt 3** ne change que la formulation. Tes faits restent les tiens.",
          ],
        },
        {
          type: "p",
          text: "Ensuite, tu relis. Lis chaque ligne réécrite à voix haute et demande-toi : pourrais-je l'expliquer en entretien ? Sinon, reviens à la version d'origine.",
        },
      ],
    },
    {
      id: "what-to-remove",
      title: "Ce qu'il faut retirer avant de coller",
      blocks: [
        {
          type: "ul",
          items: [
            "Ton numéro de téléphone, ton e-mail et ton adresse. L'IA n'en a pas besoin.",
            "Les noms d'autres personnes, comme tes références ou tes managers.",
            "Les noms de clients, les noms de projets internes et tout ce qui relève d'un accord de confidentialité.",
            "Les chiffres que ton employeur considère comme confidentiels, comme le chiffre d'affaires. Donne une fourchette ou décris l'échelle.",
          ],
        },
        {
          type: "p",
          text: `Dans ChatGPT, tu peux empêcher que tes conversations servent à entraîner les modèles : désactive « Améliorer le modèle pour tout le monde » dans Paramètres, puis Gestion des données, ou utilise une conversation temporaire ([aide OpenAI](${OPENAI_DATA_CONTROLS}), en anglais). Claude et Gemini ont leurs propres réglages de confidentialité ; vérifie-les avant de coller.`,
        },
      ],
    },
    {
      id: "worked-example",
      title: "Un exemple complet",
      blocks: [
        {
          type: "note",
          text: "L'offre, la personne et les lignes ci-dessous sont inventées, pour montrer la méthode.",
        },
        {
          type: "p",
          text: "**L'offre :** un poste de data analyst junior. Le prompt 1 renvoie ces indispensables : SQL, Tableau, « reporting auprès des parties prenantes » et « contrôles de qualité des données ». Les « plus » : Python, Salesforce.",
        },
        {
          type: "p",
          text: "**La correspondance :** le prompt 2 trouve des lignes pour SQL, le reporting et la qualité des données. Tableau ressort en MANQUE : le CV mentionne Power BI.",
        },
        {
          type: "example",
          title: "Avant",
          context: "La ligne d'origine",
          text: "Création de rapports hebdomadaires pour l'équipe commerciale avec SQL et Power BI, et nettoyage des doublons dans notre CRM.",
          why: "C'est exact, mais deux indispensables de l'offre sont noyés dans des mots généraux : « rapports pour l'équipe commerciale » et « nettoyage des doublons ».",
        },
        {
          type: "example",
          title: "Après",
          context: "Réécrite avec le prompt 3, puis relue",
          text: "Reporting hebdomadaire auprès des parties prenantes pour une équipe commerciale de 12 personnes, en SQL et Power BI ; contrôles de qualité des données qui ont supprimé environ 900 doublons dans le CRM.",
          why: "Mêmes faits, mais avec les mots de l'offre : « reporting auprès des parties prenantes » et « contrôles de qualité des données ». Power BI reste Power BI : la personne n'a jamais utilisé Tableau, donc elle ne le revendique pas.",
        },
        {
          type: "p",
          text: "Et le MANQUE sur Tableau ? N'écris pas Tableau. Si tu as utilisé un outil proche, la ligne ci-dessus le montre déjà ; en entretien, tu pourras dire que tu maîtrises Power BI et que tu es prêt à apprendre Tableau. Si l'offre fait de Tableau une exigence ferme, c'est une question d'adéquation, pas de formulation.",
        },
      ],
    },
    {
      id: "what-ai-gets-wrong",
      title: "Ce que l'IA rate quand elle adapte un CV",
      blocks: [
        {
          type: "ul",
          items: [
            "**Elle invente.** Des outils en plus, des chiffres plus ronds, une équipe que tu n'as pas dirigée. Ce sont ces lignes qui s'effondrent en entretien.",
            "**Elle gonfle les verbes.** « Participé à » devient « piloté », « contribué à » devient « porté ». Reviens en arrière sauf si c'est vrai.",
            "**Elle remplace les mots exacts par des mots proches.** « K8s » pour « Kubernetes », « JS » pour « JavaScript ». Ça compte pour la recherche, voir ci-dessous.",
            "**Elle sonne comme une IA.** Les formules toutes faites comme « fer de lance » ou « tirer parti de synergies transverses » sautent aux yeux de ceux qui lisent des CV toute la journée.",
          ],
        },
        {
          type: "p",
          text: `Le problème des mots exacts est réel dans certains logiciels de recrutement (ATS). Dans le filtre par mots-clés de Greenhouse, un mot de ta candidature ne compte que s'il correspond exactement au mot cherché par le recruteur ([aide Greenhouse](${GREENHOUSE_FILTER}), en anglais). La recherche par mots-clés de Taleo cherche aussi les mots exacts, sauf si le recruteur active les termes associés ([documentation Oracle](${TALEO_SEARCH}), en anglais). Reprends l'orthographe de l'offre, et écris une fois les abréviations dans les deux formes : « Kubernetes (K8s) ». Plus de détails dans les guides [Greenhouse](${atsPath("greenhouse")}) et [Taleo](${atsPath("taleo")}).`,
        },
        {
          type: "tool",
          tool: "aiResumeCheck",
          text: "Colle le CV réécrit dans le test gratuit « Ton CV sonne-t-il IA ? » pour voir quelles lignes ressemblent à un texte d'IA générique, et comment les rendre à nouveau personnelles.",
        },
      ],
    },
    {
      id: "check-the-result",
      title: "Compare le résultat à l'offre",
      blocks: [
        {
          type: "p",
          text: "Reprends la liste d'indispensables du prompt 1. Chaque indispensable que tu remplis vraiment doit maintenant avoir au moins une ligne qui le montre, avec les mots de l'offre. Vérifie ensuite avec un outil qui n'a pas écrit le CV :",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle l'offre et ton CV adapté dans l'outil gratuit de compatibilité avec l'offre. Il liste les compétences citées dans l'offre et celles que ton CV montre. Ce qui manque encore est soit un MANQUE, soit une ligne qui a besoin du mot de l'offre.",
        },
        {
          type: "p",
          text: `Passe ensuite les lignes modifiées dans le [vérificateur de lignes de CV](${SEO_PATHS.bulletChecker}) gratuit pour repérer les débuts faibles et les lignes sans résultat.`,
        },
      ],
    },
    {
      id: "save-versions",
      title: "Enregistre chaque version et note laquelle tu as envoyée",
      blocks: [
        {
          type: "p",
          text: `Nomme chaque fichier d'après l'offre, comme « CV-DataAnalyst-Acme-v2.pdf », et note le nom du fichier là où tu suis tes candidatures. Quand le recruteur t'appellera deux semaines plus tard, tu voudras la version qu'il a lue. Le [modèle gratuit de suivi dans Google Sheets](${blogPath("job-application-tracker-google-sheets")}) a une colonne Version du CV pour ça.`,
        },
      ],
    },
    {
      id: "when-to-stop",
      title: "Combien de temps y passer, et quand s'arrêter",
      blocks: [
        {
          type: "p",
          text: "Avec les prompts enregistrés, l'adaptation prend quelques minutes à l'IA et un peu plus pour ta relecture. Garde ce temps pour les offres qui te correspondent. Ne l'adapte pas quand :",
        },
        {
          type: "ul",
          items: [
            `**Un indispensable est un non catégorique**, comme un diplôme réglementé que tu n'as pas ou un pays où tu ne peux pas travailler. Le formulaire de candidature te refusera sans doute de toute façon ; vois [les questions éliminatoires](${blogPath("instant-rejection-knockout-questions")}).`,
            "**Le prompt 2 trouve surtout des MANQUES.** Reformuler ne règle pas un problème d'adéquation.",
            "**Tu réécris tout le CV.** Adapter, c'est changer quelques lignes, pas ton histoire.",
          ],
        },
      ],
    },
    {
      id: "the-shortcut",
      title: "Le raccourci",
      blocks: [
        {
          type: "p",
          text: `Avec ${PLANS.pro.name}, Otto adapte pour toi une copie de ton CV à une offre, avec ${PLANS.pro.limits.tailor} versions adaptées par mois, et tu relis toujours chaque ligne avant l'envoi. Remplir avec Otto, dans Otto pour Chrome, aussi avec ${PLANS.pro.name}, remplit ensuite les formulaires de candidature Workday, Greenhouse, Lever et Ashby à partir de ce CV et n'appuie jamais sur Envoyer ([voir les offres](/pricing)). L'outil de compatibilité avec l'offre et les autres vérifications de cet article restent gratuits.`,
        },
        {
          type: "p",
          text: `Tu compares encore les outils d'IA pour ta recherche d'emploi ? Des annuaires comme [AIMYTOOL](${AIMYTOOL}) les classent par catégorie, et Otto Sensei y figure aussi.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Est-ce acceptable d'utiliser ChatGPT pour adapter mon CV ?",
      answer:
        "Oui, tant que chaque ligne reste vraie. Utiliser l'IA pour mettre ta vraie expérience dans les mots de l'offre, c'est de la relecture. La laisser ajouter des outils, des chiffres ou des titres que tu n'as pas, c'est là que ça dérape.",
    },
    {
      question: "Les recruteurs voient-ils que j'ai utilisé ChatGPT ?",
      answer:
        "Ils remarquent surtout les formules toutes faites et les lignes qui se ressemblent, plus que l'outil lui-même. Remets le texte à ta façon, garde tes vrais chiffres et passe-le dans un test d'écriture IA avant l'envoi.",
    },
    {
      question: "Faut-il coller toute l'offre dans ChatGPT ?",
      answer:
        "Oui, toute l'offre, y compris les exigences et la description du poste. Laisse de côté les mentions légales de l'entreprise si elles sont longues. Le premier prompt extrait ce qui compte.",
    },
    {
      question: "Ça marche aussi avec Claude ou Gemini ?",
      answer:
        "Oui. Les prompts sont de simples consignes et fonctionnent dans tous les grands assistants conversationnels. Garde les trois étapes dans une seule conversation pour que chacune voie les réponses précédentes.",
    },
    {
      question: "Que faire des MANQUES ?",
      answer:
        "Laisse-les hors du CV. Si tu as quelque chose d'approchant, dis-le simplement, avec ses propres mots. Si un MANQUE porte sur un indispensable, décide si l'offre te correspond avant d'y passer plus de temps.",
    },
  ],
  tools: ["jobMatch", "aiResumeCheck", "bulletChecker"],
  related: [
    "quantify-resume-without-numbers",
    "instant-rejection-knockout-questions",
    "can-ats-read-pdf",
  ],
};

export default article;
