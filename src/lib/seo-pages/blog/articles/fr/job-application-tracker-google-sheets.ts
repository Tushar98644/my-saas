import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const SHEETS_NEW = "https://sheets.new";
const SHEETS_DROPDOWN = "https://support.google.com/docs/answer/186103?hl=fr";
const SHEETS_COLORS = "https://support.google.com/docs/answer/78413?hl=fr";
const WASHINGTON_LOG = "https://esd.wa.gov/job-search";
const UK_CLAIMANT_COMMITMENT =
  "https://www.gov.uk/government/publications/universal-credit-and-your-claimant-commitment-quick-guide/universal-credit-and-your-claimant-commitment";

const article: BlogArticle = {
  slug: "job-application-tracker-google-sheets",
  title: "Tableau de suivi de candidatures gratuit (Google Sheets)",
  crumb: "Suivi de candidatures Sheets",
  description:
    "Crée en trois minutes un tableau de suivi de candidatures gratuit dans Google Sheets ou Excel : colonnes, liste de statuts et formule de date de relance.",
  topic: "Recherche d'emploi",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un tableau de suivi de recherche d'emploi n'a que trois questions à régler : où ai-je postulé, où en est chaque candidature, et qui dois-je relancer aujourd'hui ? Ce modèle y répond dans une seule feuille Google Sheets, avec une date de relance qui se remplit toute seule. Il marche aussi dans Excel.",
  top: {
    kind: "template",
    title: "Le tableau, en quatre morceaux",
    intro:
      "Copie-les dans une nouvelle feuille. Les étapes ci-dessous disent où va chaque morceau. Sans inscription, sans module complémentaire.",
    parts: [
      {
        label: "Colonnes",
        hint: "À coller dans la cellule A1, puis à scinder en colonnes",
        text: "Entreprise,Poste,Lien,Logiciel de recrutement,Date de candidature,Version du CV,Statut,Prochaine étape,Date de relance,Contact,Salaire,Notes",
      },
      {
        label: "Liste des statuts",
        hint: "Le menu déroulant de la colonne G",
        text: "À postuler, Postulé, Premier appel, Entretien, Offre, Refus, Sans réponse",
      },
      {
        label: "Formule de relance",
        hint: "À coller en I2, puis à étirer vers le bas",
        text: '=SI(E2="";"";E2+7)',
      },
      {
        label: "Règle de couleur « à relancer »",
        hint: "Formule personnalisée pour A2:L1000",
        text: '=ET($G2="Postulé";$I2<>"";$I2<=AUJOURDHUI())',
      },
    ],
  },
  sections: [
    {
      id: "set-it-up",
      title: "L'installer en trois étapes",
      blocks: [
        {
          type: "ol",
          items: [
            `**Crée la feuille et la ligne d'en-tête.** Ouvre [sheets.new](${SHEETS_NEW}) pour créer une feuille Google Sheets vierge. Colle la ligne Colonnes en A1, puis choisis Données, puis Scinder le texte en colonnes. Fige la ligne avec Affichage, puis Figer, puis 1 ligne.`,
            `**Ajoute le menu déroulant des statuts.** Sélectionne la colonne G à partir de G2, choisis Insertion, puis Menu déroulant, et saisis les sept statuts comme options ([la marche à suivre de Google](${SHEETS_DROPDOWN})).`,
            `**Ajoute la date de relance et la couleur.** Colle la formule en I2 et étire-la vers le bas ; mets la colonne I au format date avec Format, puis Nombre, puis Date. Sélectionne ensuite A2:L1000, choisis Format, puis Mise en forme conditionnelle, prends « La formule personnalisée est » et colle la règle de couleur ([la marche à suivre de Google](${SHEETS_COLORS})). Les lignes à relancer s'allument.`,
          ],
        },
        {
          type: "note",
          text: "Les formules sont écrites pour une feuille réglée en français (noms de fonctions en français, points-virgules). Si ta feuille est en anglais, utilise IF, AND, TODAY et COUNTIF avec des virgules. Sur Excel, colle la ligne Colonnes en A1 et utilise Données, puis Convertir, avec la virgule comme séparateur. Le menu déroulant passe par Validation des données avec une Liste, et la règle de couleur par Mise en forme conditionnelle, Nouvelle règle, « Utiliser une formule ». Les formules marchent telles quelles.",
        },
      ],
    },
    {
      id: "columns",
      title: "À quoi sert chaque colonne",
      blocks: [
        {
          type: "table",
          caption: "Les douze colonnes",
          head: ["Colonne", "Quoi y mettre", "Pourquoi elle est là"],
          rows: [
            ["Entreprise", "Le nom de l'employeur", "Trier, et repérer les candidatures en double"],
            [
              "Poste",
              "L'intitulé exact de l'offre",
              "Deux postes dans la même entreprise se ressemblent avec le temps",
            ],
            [
              "Lien",
              "L'adresse de l'offre",
              "Les offres disparaissent ; garde aussi une copie du texte dans Notes",
            ],
            [
              "Logiciel de recrutement",
              "Workday, Greenhouse, Lever, etc. (souvent visible dans l'adresse de la page de candidature)",
              "Chacun a ses propres mots de statut et son propre identifiant",
            ],
            [
              "Date de candidature",
              "Le jour de l'envoi",
              "La formule de relance compte à partir de là",
            ],
            [
              "Version du CV",
              "Le nom du fichier envoyé, comme « CV-DataAnalyst-v3 »",
              "Pour te préparer avec la version qu'ils ont vraiment lue",
            ],
            ["Statut", "L'un des sept statuts", "Un coup d'œil montre où en est tout"],
            [
              "Prochaine étape",
              "Ce que tu vas faire ensuite, en quelques mots",
              "La feuille devient une liste de tâches",
            ],
            [
              "Date de relance",
              "Remplie par la formule : une semaine après la candidature",
              "Pour que rien ne passe à la trappe",
            ],
            [
              "Contact",
              "Recruteur ou personne qui t'a coopté, avec mail ou LinkedIn",
              "Qui relancer",
            ],
            [
              "Salaire",
              "La fourchette affichée, s'il y en a une",
              "Utile quand vient la question du salaire",
            ],
            [
              "Notes",
              "Référence de l'offre, noms des personnes rencontrées, le reste",
              "Ta mémoire",
            ],
          ],
        },
        {
          type: "p",
          text: `Les deux colonnes que la plupart des modèles oublient sont les plus utiles. **Version du CV** compte dès que tu adaptes ton CV à chaque offre : quand un recruteur appelle, tu veux avoir sous les yeux la version qu'il a vue. **Logiciel de recrutement** te dit comment lire le statut du portail (vois [les statuts de candidature Workday](${blogPath("workday-application-status")})) et quel identifiant utiliser.`,
        },
      ],
    },
    {
      id: "statuses",
      title: "Une seule liste de statuts, utilisée toujours de la même façon",
      blocks: [
        {
          type: "table",
          caption: "Les sept statuts",
          head: ["Statut", "À utiliser quand"],
          rows: [
            ["À postuler", "Tu comptes postuler mais tu ne l'as pas encore fait"],
            ["Postulé", "Tu as envoyé la candidature"],
            ["Premier appel", "Un appel avec un recruteur ou un premier échange est prévu ou fait"],
            ["Entretien", "Tu passes des entretiens avec l'équipe"],
            ["Offre", "Tu as reçu une offre"],
            ["Refus", "Ils ont dit non"],
            ["Sans réponse", "Tu as relancé, toujours rien ; tu es passé à autre chose"],
          ],
        },
        {
          type: "p",
          text: "Tiens-t'en à ces sept. Une liste de vingt statuts est difficile à tenir à jour, et les comptes ci-dessous perdent leur sens.",
        },
      ],
    },
    {
      id: "follow-up-formula",
      title: "Comment marchent la date de relance et les couleurs",
      blocks: [
        {
          type: "p",
          text: "La formule de la colonne I ajoute sept jours à la date de la colonne E, et reste vide tant qu'aucune date n'est saisie. Tu préfères deux semaines ? Remplace le 7 par 14.",
        },
        {
          type: "p",
          text: 'La règle de couleur surligne une ligne quand son statut est toujours Postulé et que sa date de relance est aujourd\'hui ou avant. Une fois la relance envoyée, change à la main la date en I pour le prochain point, ou fais avancer le statut. Ajoute une deuxième règle avec la formule =OU($G2="Refus";$G2="Sans réponse") et un fond gris pour estomper les lignes closes.',
        },
      ],
    },
    {
      id: "weekly-review",
      title: "Un point hebdomadaire de 15 minutes",
      blocks: [
        {
          type: "ol",
          items: [
            "Trie par Date de relance et envoie les relances prévues.",
            "Mets à jour chaque statut qui a changé cette semaine. Vérifie le portail de chaque logiciel pour les candidatures restées silencieuses.",
            "Passe en Sans réponse tout ce qui a 30 jours sans réponse.",
            "Regarde les lignes À postuler et choisis celles qui valent une candidature cette semaine.",
            "Jette un œil aux comptes (section suivante) et décide d'une seule chose à changer.",
          ],
        },
      ],
    },
    {
      id: "numbers-to-watch",
      title: "Les chiffres à surveiller",
      blocks: [
        {
          type: "p",
          text: "Mets ces formules dans une colonne libre ou un deuxième onglet pour compter chaque statut :",
        },
        {
          type: "ul",
          items: [
            '=NB.SI(G:G;"Postulé") pour les candidatures en cours.',
            '=NB.SI(G:G;"Premier appel") pour les premiers appels.',
            '=NB.SI(G:G;"Entretien") pour les entretiens.',
          ],
        },
        {
          type: "p",
          text: `L'endroit où les chiffres bloquent te dit quoi corriger. Beaucoup de candidatures et aucun premier appel : c'est en général le CV ou l'adéquation au poste ; vérifie que chaque CV montre les exigences clés de l'offre avec l'outil gratuit de [compatibilité avec l'offre](${SEO_PATHS.jobMatch}). Des premiers appels qui ne mènent pas à des entretiens : c'est le premier échange. Des entretiens qui ne mènent pas à des offres : ce sont les entretiens.`,
        },
      ],
    },
    {
      id: "job-search-log",
      title: "S'en servir comme journal de recherche d'emploi",
      blocks: [
        {
          type: "p",
          text: `Si tu touches une allocation chômage, on peut te demander de prouver tes recherches. En France, France Travail attend des démarches actives de recherche d'emploi et peut te demander de les justifier. Ailleurs, l'État de Washington, aux États-Unis, impose de tenir un journal de toutes tes démarches et peut contacter les employeurs que tu y listes ([Washington ESD](${WASHINGTON_LOG}), en anglais). Au Royaume-Uni, l'engagement signé pour l'Universal Credit peut inclure une recherche d'emploi régulière ([GOV.UK](${UK_CLAIMANT_COMMITMENT}), en anglais).`,
        },
        {
          type: "p",
          text: "Cette feuille contient déjà l'essentiel de ce que demandent ces journaux : l'employeur, le poste, la date et le contact. Les règles varient selon le pays et l'organisme : vérifie ce que demande le tien et ajoute toute colonne manquante, comme le canal de candidature.",
        },
      ],
    },
    {
      id: "when-a-sheet-stops-working",
      title: "Quand la feuille ne suit plus",
      blocks: [
        {
          type: "p",
          text: "Une feuille marche bien jusqu'au moment où tu postules à beaucoup d'offres par semaine et où les nouvelles arrivent par mail plus vite que tu ne peux les recopier. C'est là qu'on arrête de la mettre à jour.",
        },
        {
          type: "p",
          text: `Le [suivi de candidatures](${SEO_PATHS.applicationTracker}) d'Otto garde les mêmes informations sur un tableau, avec le CV envoyé et un rappel de relance. Un compte gratuit suit ${TRACKER_LIMITS.free} candidature. ${PLANS.pro.name} en suit jusqu'à ${TRACKER_LIMITS.pro.toLocaleString("fr")} et se met à jour à partir de tes mails de recrutement : tu les transfères vers ta propre adresse Otto avec un filtre Gmail, et un mail « merci pour votre candidature » ajoute le poste tandis qu'une invitation à un entretien le fait avancer ([voir les offres](/pricing)).`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Avant d'ajouter ta prochaine candidature à la feuille, vérifie la version du CV que tu envoies avec le vérificateur de CV gratuit. Il montre le texte qu'un logiciel de recrutement tire de ton fichier.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Existe-t-il une version Excel de ce tableau ?",
      answer:
        "Les mêmes morceaux marchent dans Excel. Colle les colonnes en A1 et utilise Convertir, crée le menu déroulant avec Validation des données, et ajoute la règle de couleur avec Mise en forme conditionnelle et « Utiliser une formule ».",
    },
    {
      question: "Quelles colonnes mettre dans un tableau de suivi de candidatures ?",
      answer:
        "Au minimum l'entreprise, le poste, le lien, la date de candidature, le statut et la date de relance. La version du CV et le logiciel de recrutement valent le coup : ils te disent quel fichier le recruteur a vu et comment lire le statut du portail.",
    },
    {
      question: "Quand relancer une candidature ?",
      answer:
        "Environ une semaine après la candidature est un moment courant pour prendre des nouvelles, d'où les sept jours de la formule. Adapte-la à ton rythme, et relance une ou deux fois, pas plus.",
    },
    {
      question: "Faut-il noter les offres auxquelles je n'ai pas encore postulé ?",
      answer:
        "Oui, avec le statut À postuler. Tu gardes le lien de l'offre et tu peux planifier ta semaine. Supprime pendant ton point hebdomadaire les lignes que tu as écartées.",
    },
    {
      question: "Puis-je m'en servir pour justifier mes recherches auprès de France Travail ?",
      answer:
        "Il couvre l'essentiel de ce que demandent ces justificatifs, mais chaque organisme fixe ses propres règles. Vérifie ce que demande le tien et ajoute toute colonne manquante, comme le canal de candidature.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "workday-application-status",
    "tailor-resume-with-chatgpt",
    "instant-rejection-knockout-questions",
  ],
};

export default article;
