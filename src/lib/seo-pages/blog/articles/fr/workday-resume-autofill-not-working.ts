import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const NEVADA_NOTICE =
  "https://workday.nevada.edu/resume-parsing-on-the-career-site-is-not-functional/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

const article: BlogArticle = {
  slug: "workday-resume-autofill-not-working",
  title: "Workday remplit mal ton CV ? 7 solutions à essayer",
  crumb: "Remplissage Workday",
  description:
    "Le remplissage auto de Workday oublie tes compétences ou coupe tes postes ? Sept solutions tirées de sa doc, et une checklist avant de cliquer sur Suivant.",
  topic: "Candidatures",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Tu as importé ton CV, et Workday a rempli la moitié du formulaire de travers : postes fusionnés, dates manquantes, compétences vides. Une partie est voulue, et l'essentiel du reste vient de la mise en page du fichier. Voici sept solutions, en commençant par ce que dit la documentation de Workday.",
  top: {
    kind: "checklist",
    title: "À faire avant d'importer ton CV dans Workday",
    intro:
      "Un point par solution ci-dessous. La plupart des candidats n'ont besoin que des cinq premiers.",
    items: [
      "Prévois de saisir toi-même tes compétences et tes langues. Le lecteur de Workday ne les remplit jamais.",
      "Utilise un CV à une colonne, sans images, tableaux ni zones de texte.",
      "Donne à chaque poste une ligne claire : intitulé, employeur et dates comme « mars 2023 à aujourd'hui ».",
      "Importe un PDF dont tu peux surligner le texte, ou un DOCX.",
      "Vérifie chaque page remplie avant de cliquer sur Suivant : découpage des postes, dates, diplôme et établissement.",
      "Garde un bloc à copier-coller avec tes postes et tes réponses pour les parties à ressaisir.",
      "Si le remplissage automatique du navigateur ou du gestionnaire de mots de passe gêne le formulaire, désactive-le pour cette page.",
    ],
  },
  sections: [
    {
      id: "two-problems",
      title: "D'abord, quel remplissage automatique coince ?",
      blocks: [
        {
          type: "p",
          text: "« Remplissage automatique » désigne deux choses différentes sur une candidature Workday, et les solutions diffèrent :",
        },
        {
          type: "ul",
          items: [
            "**Le lecteur de CV de Workday.** Beaucoup de sites carrières commencent par une option « Remplir automatiquement avec le CV » (Autofill with Resume). Workday lit ton fichier et remplit la partie Mon expérience : postes, formation, etc. Ici, les problèmes viennent du fichier.",
            "**Ton navigateur, ton gestionnaire de mots de passe ou une extension.** Ils remplissent les cases en devinant ce que chaque champ attend. Ici, les problèmes viennent de la devinette : ton numéro de téléphone dans le champ de l'indicatif, ta rue dans la case de la ville.",
          ],
        },
        {
          type: "p",
          text: "Les solutions 1 à 5 concernent le lecteur de Workday. Les solutions 6 et 7 servent à remplir le formulaire plus vite quand le lecteur ne t'aide pas.",
        },
      ],
    },
    {
      id: "fix-1-skills",
      title: "Solution 1 : saisis toi-même tes compétences et tes langues",
      blocks: [
        {
          type: "p",
          text: `Ce n'est pas un bug. Le guide d'administration de Workday indique que son lecteur de CV ne remplit pas du tout les champs Compétences et Langues ([documentation Workday](${WORKDAY_PARSING}), en anglais). S'ils sont vides après l'import, tout fonctionne comme prévu.`,
        },
        {
          type: "p",
          text: "Saisis les compétences de ton CV que l'offre cite aussi, avec l'orthographe de l'offre. Le champ propose en général des suggestions pendant que tu tapes ; choisis la plus proche.",
        },
      ],
    },
    {
      id: "fix-2-layout",
      title: "Solution 2 : une colonne, sans images, tableaux ni zones de texte",
      blocks: [
        {
          type: "p",
          text: `La même page de Workday indique que ce que le lecteur extrait dépend de la mise en page et de l'ordre des mots, et que les fichiers sans images fonctionnent le mieux ([documentation Workday](${WORKDAY_PARSING}), en anglais). Un modèle à deux colonnes, une barre latérale avec tes compétences ou des postes présentés dans un tableau peuvent tous ressortir dans le désordre.`,
        },
        {
          type: "p",
          text: `Si ton CV a été conçu dans un outil de design, fais une copie simple à une colonne rien que pour les candidatures. Les [modèles de CV](${SEO_PATHS.resumeTemplates}) gratuits comprennent deux formats à une colonne à télécharger en PDF. [Les ATS lisent-ils les PDF, les CV Canva ou à deux colonnes ?](${blogPath("can-ats-read-pdf")}) explique ce qui coince avec chaque mise en page.`,
        },
      ],
    },
    {
      id: "fix-3-headers-dates",
      title: "Solution 3 : des en-têtes de poste clairs et des dates simples",
      blocks: [
        {
          type: "p",
          text: "Celle-ci ne vient pas de la documentation de Workday : c'est la solution que candidats et services carrières conseillent le plus souvent. Un lecteur doit deviner où un poste finit et où le suivant commence, et il s'appuie pour ça sur l'intitulé, l'employeur et les dates.",
        },
        {
          type: "ul",
          items: [
            "Mets l'intitulé, l'employeur et les dates de chaque poste sur une ou deux lignes à part, toujours dans le même ordre.",
            "Écris les dates de la même façon partout : « mars 2023 à aujourd'hui » ou « 03/2023 à 05/2025 ». Évite les saisons et les années seules.",
            "Si tu as occupé deux postes dans une même entreprise, donne à chacun son intitulé et ses dates.",
            "Utilise des titres de rubrique simples : Expérience, Formation, Compétences.",
          ],
        },
      ],
    },
    {
      id: "fix-4-file",
      title: "Solution 4 : un PDF avec du vrai texte, ou un DOCX",
      blocks: [
        {
          type: "p",
          text: `Ouvre ton PDF et essaie de surligner une phrase. Si tu n'y arrives pas, le fichier est une image de texte, et les lecteurs n'en tirent rien. Le centre d'aide de Lever dit la même chose de son propre lecteur : il ne lit pas les images, ni sans doute un fichier dont on ne peut pas surligner le texte ([aide Lever](${LEVER_PARSING}), en anglais). Exporte à nouveau depuis Word ou Google Docs, ou importe plutôt un DOCX.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Importe ton fichier dans le vérificateur de CV gratuit pour voir le texte qu'en tire le logiciel de recrutement (ATS), dans l'ordre où il le lit. Si tes postes ressortent en désordre ici, Workday les mélangera sans doute aussi.",
        },
      ],
    },
    {
      id: "fix-5-check-each-page",
      title: "Solution 5 : vérifie chaque page avant de cliquer sur Suivant",
      blocks: [
        {
          type: "p",
          text: "Même un fichier propre demande une vérification. Sur la page Mon expérience, cherche :",
        },
        {
          type: "ul",
          items: [
            "Deux postes fusionnés en un, ou un poste coupé en deux.",
            "Des puces collées dans la description du mauvais poste.",
            "Un poste actuel avec une date de fin, ou un ancien poste marqué comme actuel.",
            "Le diplôme et la spécialité laissés vides. Ce sont souvent des listes déroulantes, que les lecteurs remplissent rarement.",
            "Ton nom, ton e-mail ou ton téléphone pris au mauvais endroit.",
          ],
        },
        {
          type: "p",
          text: "Corrige-les sur la page. Ce que lit le recruteur, c'est souvent le formulaire, pas ton fichier.",
        },
      ],
    },
    {
      id: "fix-6-copy-paste-block",
      title: "Solution 6 : garde un bloc à copier-coller",
      blocks: [
        {
          type: "p",
          text: "Les formulaires Workday demandent toujours les mêmes choses. Garde une note en texte brut avec chaque poste et chaque réponse dans l'ordre du formulaire, et colle champ par champ.",
        },
        {
          type: "example",
          title: "Un poste, prêt à coller",
          context: "Détails inventés ; remplace-les par les tiens",
          text: "Intitulé du poste : Chargé de support client | Entreprise : Brightline Software | Lieu : Lyon | Du : 04/2023 | Au : aujourd'hui | Description : Réponse à environ 40 tickets par jour, par chat et par e-mail, pour une application de planning. Rédaction de 12 articles d'aide que l'équipe cite encore dans ses réponses. Formation de trois nouveaux arrivants à notre outil de tickets.",
          why: "Chaque élément correspond à un champ Workday, les dates suivent un seul format et la description se colle proprement dans une seule case.",
        },
        {
          type: "p",
          text: "Ajoute tes réponses habituelles à la même note : autorisation de travail, besoin de sponsoring, préavis, prétentions salariales, comment tu as connu l'offre. Réponds-y toujours de la même façon.",
        },
      ],
    },
    {
      id: "fix-7-extension",
      title: "Solution 7 : un outil de remplissage qui connaît Workday",
      blocks: [
        {
          type: "p",
          text: "Le remplissage automatique classique du navigateur a été conçu pour les pages de paiement, pas pour des formulaires de candidature sur plusieurs pages : il se trompe souvent. S'il remplit toujours les mauvaises cases sur une page Workday, désactive-le pour cette page et colle plutôt depuis ton bloc.",
        },
        {
          type: "p",
          text: `Otto pour Chrome est conçu pour ces formulaires. Avec ${PLANS.pro.name}, Remplir avec Otto remplit les candidatures Workday, Greenhouse, Lever et Ashby à partir de ton CV et de tes réponses enregistrées. Ce dont il n'est pas sûr t'attend, il te laisse les questions d'auto-identification et de consentement, et il n'appuie jamais sur Envoyer ([voir les offres](/pricing)). Le badge et la correspondance des compétences d'Otto pour Chrome sont gratuits ([outils gratuits](${SEO_PATHS.freeTools})).`,
        },
      ],
    },
    {
      id: "when-the-site-is-broken",
      title: "Quand ce n'est pas toi : le lecteur du site est en panne",
      blocks: [
        {
          type: "p",
          text: `Il arrive que la lecture des CV soit en panne ou désactivée sur le site d'un employeur. L'University of Nevada, par exemple, a publié un avis indiquant que la lecture des CV de son site carrières ne remplissait rien, et demandait aux candidats de saisir leurs informations à la main ([avis](${NEVADA_NOTICE}), en anglais). Si un fichier propre à une colonne ne remplit rien du tout, saute le remplissage automatique et choisis « Postuler manuellement » (Apply Manually) si le site le propose.`,
        },
      ],
    },
    {
      id: "keep-a-list",
      title: "Chaque employeur, c'est un nouveau compte Workday",
      blocks: [
        {
          type: "p",
          text: `Chaque employeur a son propre site Workday : tu crées donc en général un compte et tu réimportes ton CV pour chaque entreprise. Workday a annoncé un [profil candidat](${WORKDAY_CANDIDATE_PROFILE}) réutilisable (en anglais) qui remplira les champs standards à partir d'informations enregistrées, attendu début 2027. D'ici là, tiens une liste des entreprises où tu as postulé et de l'e-mail de connexion utilisé pour chacune. Le [modèle gratuit de suivi dans Google Sheets](${blogPath("job-application-tracker-google-sheets")}) a une colonne pour le logiciel de recrutement, et [les statuts de candidature Workday](${blogPath("workday-application-status")}) expliquent ce que tu verras après avoir postulé.`,
        },
        {
          type: "p",
          text: `Plus de détails sur ce que dit la documentation de Workday à propos des CV dans le [guide Workday](${atsPath("workday")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Pourquoi Workday ne remplit-il pas mes compétences ?",
      answer:
        "Le lecteur de CV de Workday ne remplit pas les champs Compétences et Langues, d'après le guide d'administration de Workday lui-même. Saisis-les toi-même, avec l'orthographe de l'offre.",
    },
    {
      question: "Pourquoi Workday fusionne-t-il ou coupe-t-il mes postes ?",
      answer:
        "Le lecteur devine où commence chaque poste à partir de la mise en page, des intitulés et des dates. Les colonnes, les tableaux et les formats de date mélangés le perdent. Un fichier à une colonne avec une ligne claire intitulé, employeur et dates pour chaque poste règle en général le problème.",
    },
    {
      question: "Faut-il importer un PDF ou un fichier Word dans Workday ?",
      answer:
        "Les deux marchent si le texte est réel. Vérifie que tu peux surligner le texte de ton PDF ; sinon, importe plutôt un DOCX. Si l'offre demande un format précis, utilise celui-là.",
    },
    {
      question: "Puis-je sauter le remplissage automatique de Workday ?",
      answer:
        "En général, oui. Beaucoup de sites carrières Workday proposent une option pour postuler manuellement, et tu peux quand même joindre ton CV. C'est plus long, mais tu maîtrises chaque champ.",
    },
    {
      question: "Un mauvais remplissage nuit-il à ma candidature ?",
      answer:
        "Ça peut, si tu laisses des erreurs, car les recruteurs lisent souvent le formulaire rempli. Vérifie chaque page avant de cliquer sur Suivant et corrige ce qui est sorti de travers.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "can-ats-read-pdf",
    "workday-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
