import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath, comparePath } from "../../../paths";

const GREENHOUSE_PARSE =
  "https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse";
const LEVER_PARSING = "https://help.lever.co/s/article/Understanding-Resume-Parsing";
const WORKDAY_PARSING =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html";
const TALEO_SEARCH =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21c/otrcg/c-advancedsearchkeywords.html";
const WORKABLE_FILES =
  "https://help.workable.com/hc/en-us/articles/115012238108-What-types-of-files-can-be-uploaded-on-the-application-form";
const SAP_PARSING = "https://userapps.support.sap.com/sap/support/knowledge/en/2081576";
const RECRUITEE_PARSING = "https://support.recruitee.com/articles/4752121";

const article: BlogArticle = {
  slug: "can-ats-read-pdf",
  title: "CV PDF, Canva ou deux colonnes : l'ATS sait-il le lire ?",
  crumb: "L'ATS lit-il ton CV ?",
  description:
    "Un logiciel de recrutement lit-il un CV PDF, Canva ou en deux colonnes ? Ce que disent Greenhouse, Workday et Lever, et comment tester ton fichier.",
  topic: "CV",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Oui, les grands logiciels de recrutement lisent les PDF, à condition que le texte soit du vrai texte. Les problèmes viennent de la mise en page : images, zones de texte, colonnes latérales et certaines colonnes. Voici ce que dit l'éditeur de chaque logiciel, et comment tester ton fichier en une minute.",
  top: {
    kind: "tool",
    tool: "resumeChecker",
    title: "Teste ton fichier en 60 secondes",
    intro:
      "Importe ton CV en PDF ou Word dans le vérificateur de CV gratuit. Il montre le texte qu'un logiciel de recrutement tire de ton fichier, dans l'ordre de lecture, et signale les colonnes, les zones de texte et les coordonnées coincées dans un en-tête. Sans compte. Pas envie d'importer ? Ouvre ton PDF, sélectionne tout, copie et colle dans un éditeur de texte brut : ce que tu vois est à peu près ce que lit le logiciel.",
  },
  sections: [
    {
      id: "short-answer",
      title: "En bref",
      blocks: [
        {
          type: "ul",
          items: [
            "**PDF :** oui, si tu peux surligner le texte. Un PDF scanné ou composé d'images est illisible.",
            "**Word (DOCX) :** oui. Taleo et Workable citent tous deux les fichiers Word dans leur documentation.",
            "**Canva :** souvent, mais ses colonnes latérales, ses cadres de texte et ses icônes peuvent mélanger l'ordre de lecture. Teste-le.",
            "**Deux colonnes :** parfois. Greenhouse et Recruitee disent tous deux que les colonnes gênent leur lecture.",
          ],
        },
        {
          type: "p",
          text: "Chaque employeur configure son logiciel de recrutement (ATS) à sa façon : personne ne peut te dire à l'avance comment une entreprise donnée traitera ton fichier. Ce que tu peux faire, c'est vérifier que ton fichier livre son texte proprement, dans le bon ordre.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Ce que dit chaque logiciel sur les fichiers et la mise en page",
      blocks: [
        {
          type: "p",
          text: "Chaque ligne vient des pages d'aide ou de la documentation de l'éditeur (en anglais).",
        },
        {
          type: "table",
          caption: "Fichiers et mises en page de CV, par logiciel de recrutement",
          head: ["Logiciel", "Ce que dit sa documentation", "Source"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "Ne lit pas les CV de plus de 2,5 Mo. Les colonnes, les tableaux et les coordonnées placées dans un en-tête, un pied de page ou une zone de texte le gênent.",
              `[Aide Greenhouse](${GREENHOUSE_PARSE})`,
            ],
            [
              `[Lever](${atsPath("lever")})`,
              "Ne lit pas les images, ni sans doute un fichier dont on ne peut pas surligner le texte.",
              `[Aide Lever](${LEVER_PARSING})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "Ce qu'il lit dépend de la mise en page et de l'ordre des mots ; les fichiers sans images marchent le mieux. Ne remplit jamais les champs Compétences ni Langues.",
              `[Doc Workday](${WORKDAY_PARSING})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "La recherche par mots-clés lit les fichiers joints en PDF, Word, RTF, texte et HTML.",
              `[Doc Oracle](${TALEO_SEARCH})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Accepte PDF, DOC, DOCX, RTF, HTML ou ODT, jusqu'à 5 Mo.",
              `[Aide Workable](${WORKABLE_FILES})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Les PDF scannés ou faits à partir d'images se lisent mal. Les listes déroulantes ne se remplissent jamais à partir du CV.",
              `[Note SAP](${SAP_PARSING})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Les colonnes, les graphiques, le texte dans des images ou un e-mail présent seulement dans l'en-tête ou le pied de page le gênent souvent.",
              `[Aide Recruitee](${RECRUITEE_PARSING})`,
            ],
          ],
        },
        {
          type: "p",
          text: `La règle est partout la même : du vrai texte, un seul ordre de lecture, les coordonnées dans le corps du CV. Les [guides des logiciels de recrutement](${SEO_PATHS.ats}) détaillent chaque logiciel.`,
        },
      ],
    },
    {
      id: "pdf-or-word",
      title: "PDF ou Word : lequel envoyer ?",
      blocks: [
        {
          type: "ol",
          items: [
            "**Si l'offre ou le formulaire impose un format, prends celui-là.** La question est réglée.",
            "**Sinon, un PDF avec du vrai texte est un bon choix par défaut.** Il s'affiche pareil sur tous les écrans, et tous les logiciels ci-dessus le lisent.",
            "**Envoie un DOCX** si ton PDF échoue au test du surlignage et que tu ne peux pas corriger l'export, ou si un recruteur demande un fichier modifiable.",
            "**Garde un fichier léger.** Greenhouse s'arrête à 2,5 Mo et Workable à 5 Mo. Un CV en texte pèse en général bien moins ; un gros fichier cache souvent une image ou une police intégrée.",
          ],
        },
      ],
    },
    {
      id: "canva",
      title: "Un ATS peut-il lire un CV Canva ?",
      blocks: [
        {
          type: "p",
          text: "Canva exporte du vrai texte : les mots sont donc en général là. Le problème, c'est l'ordre. Un design Canva est un ensemble de blocs posés sur une page, et un logiciel peut les lire dans l'ordre où ils ont été ajoutés, pas dans celui que suit ton œil. Une colonne de compétences peut se retrouver au milieu d'une expérience, ou ton nom tout en bas.",
        },
        {
          type: "ul",
          items: [
            "Choisis un design sur une seule colonne, ou déplace le contenu de la colonne latérale dans la colonne principale.",
            "Mets ton e-mail et ton téléphone dans le corps du CV, pas dans un bandeau d'en-tête ou une forme.",
            "Remplace les icônes (un combiné, une enveloppe) par des mots : « Téléphone », « E-mail ».",
            "Télécharge en PDF standard, sans aucune option qui aplatit le fichier en image.",
            "Fais le test du copier-coller ou passe le fichier téléchargé dans le vérificateur de CV.",
          ],
        },
        {
          type: "p",
          text: `Tu veux une mise en page sur une colonne dès le départ ? La [comparaison Otto et Canva](${comparePath("canva")}) montre la différence pour un CV.`,
        },
      ],
    },
    {
      id: "two-columns",
      title: "Un ATS peut-il lire un CV en deux colonnes ?",
      blocks: [
        {
          type: "p",
          text: "Parfois. Un logiciel qui lit la page en ligne droite mélange les deux colonnes ligne par ligne : la moitié d'un intitulé de poste, puis la moitié d'une compétence. Un logiciel qui comprend les colonnes s'en sort. Tu ne peux pas savoir lequel utilise l'employeur, et Greenhouse comme Recruitee citent les colonnes comme un problème connu.",
        },
        {
          type: "p",
          text: "Le vérificateur de CV signale une mise en page en deux colonnes et montre l'ordre dans lequel il lit ton texte. Si l'ordre est faux chez lui, pars du principe qu'il l'est aussi dans certains logiciels de recrutement. S'il lit proprement, c'est mieux, mais une seule colonne reste le choix le plus sûr.",
        },
      ],
    },
    {
      id: "other-layout-details",
      title: "En-têtes, icônes, tableaux, liens et polices",
      blocks: [
        {
          type: "table",
          caption: "Les petits choix de mise en page, et quoi faire",
          head: ["Élément", "Le risque", "Que faire"],
          rows: [
            [
              "En-tête et pied de page",
              "Greenhouse et Recruitee disent que des coordonnées placées seulement là peuvent être ignorées",
              "Mettre ton nom, ton e-mail et ton téléphone dans le corps du CV",
            ],
            [
              "Tableaux",
              "Les cellules peuvent être lues dans le désordre",
              "Utiliser des lignes simples et des tabulations",
            ],
            [
              "Icônes et symboles",
              "Lus comme des caractères bizarres, ou ignorés",
              "Utiliser des mots : E-mail, Téléphone, LinkedIn",
            ],
            [
              "Liens",
              "Un lien caché derrière un mot peut disparaître",
              "Écrire l'adresse en clair, comme linkedin.com/in/tonnom",
            ],
            [
              "Polices",
              "Une police inhabituelle peut transformer des lettres en mauvais caractères",
              "Utiliser une police courante et faire le test du copier-coller",
            ],
            [
              "Puces, gras, italique",
              "Rarement un problème en soi",
              "Garder des puces rondes simples et une mise en forme légère",
            ],
          ],
        },
      ],
    },
    {
      id: "scanned-pdfs",
      title: "PDF scannés et PDF images",
      blocks: [
        {
          type: "p",
          text: "Un scan, une photo prise au téléphone enregistrée en PDF ou un design exporté en image ne contient aucun texte, seulement des pixels. Lever et SAP disent tous deux que leurs logiciels ne savent pas les lire. Le test est simple : si tu ne peux pas surligner un mot dans le PDF, repars du document d'origine et exporte un nouveau PDF, ou envoie un DOCX.",
        },
      ],
    },
    {
      id: "the-fix",
      title: "La solution : un modèle sur une colonne",
      blocks: [
        {
          type: "p",
          text: `Si ton fichier échoue au test, le plus rapide est en général de changer de mise en page, pas de réécrire ton CV. Les [modèles de CV](${SEO_PATHS.resumeTemplates}) d'Otto tiennent chacun sur une colonne de vrai texte, et chaque PDF est testé en le relisant. Deux d'entre eux, Classic et Compact, se téléchargent gratuitement en PDF. Tu peux coller ton contenu dans le [créateur de CV](${SEO_PATHS.resumeBuilder}) et changer de format sans tout retaper.`,
        },
        {
          type: "p",
          text: `Tu postules via Workday ? [Quand le remplissage automatique de Workday ne marche pas](${blogPath("workday-resume-autofill-not-working")}) explique quoi vérifier dans le formulaire lui-même.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Un ATS peut-il lire un PDF fait avec LaTeX ?",
      answer:
        "En général oui, car LaTeX produit du vrai texte. Certaines polices et certains caractères spéciaux ressortent mal au copier-coller : fais le test ou passe le fichier dans le vérificateur de CV, et corrige tout ce qui devient un symbole bizarre.",
    },
    {
      question: "Un CV fait sur Google Docs convient-il à un ATS ?",
      answer:
        "Oui. Utilise Fichier, puis Télécharger, et choisis PDF ou Word. Les deux gardent du vrai texte. N'envoie pas un lien de partage, sauf si le formulaire le demande.",
    },
    {
      question: "Mon CV doit-il tenir sur une page pour un ATS ?",
      answer:
        "Non. Le nombre de pages ne change rien à la lecture du texte. La longueur, c'est pour la personne qui lit : une page est courante en début de carrière, deux pages sont normales avec plus d'expérience, comme en France.",
    },
    {
      question: "Un ATS peut-il lire les puces ?",
      answer:
        "Oui. Les puces rondes simples ne posent pas de problème. Les symboles inhabituels, comme des flèches ou des coches issues d'une police spéciale, peuvent devenir des caractères bizarres : teste-les.",
    },
    {
      question: "Un ATS peut-il lire les liens ?",
      answer:
        "Il lit le texte que tu vois. Si le lien se cache derrière un mot comme « Portfolio », l'adresse peut se perdre : écris-la en entier.",
    },
  ],
  tools: ["resumeChecker", "jobMatch", "bulletChecker"],
  related: [
    "workday-resume-autofill-not-working",
    "tailor-resume-with-chatgpt",
    "quantify-resume-without-numbers",
  ],
};

export default article;
