import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { atsPath, blogPath } from "../../../paths";

const HR_DIVE =
  "https://www.hrdive.com/news/near-instant-rejections-may-have-changed-job-search-behavior/875085/";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const WORKDAY_RULES =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ICIMS_KNOCKOUT = "https://www.icims.com/blog/recruiting-process-automation/";
const TALEO_DISQUALIFY =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-prescreeningsectioninrequisition.html";
const SAP_DISQUALIFY = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const SMARTRECRUITERS_KNOCKOUT =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/creating-rejection-screening-questions_ed2425b9-fd44-4e3d-ab8b-e96adca1c225";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const BAMBOOHR_DISQUALIFY = "https://help.bamboohr.com/s/article/587638";
const RECRUITEE_KNOCKOUT = "https://support.recruitee.com/articles/6108676";

const article: BlogArticle = {
  slug: "instant-rejection-knockout-questions",
  title: "Refus quelques minutes après ta candidature : pourquoi ?",
  crumb: "Refus instantanés",
  description:
    "Refusé quelques minutes après avoir postulé ? C'est souvent une question éliminatoire. Comment chaque logiciel les gère, et quoi vérifier d'abord.",
  topic: "Candidatures",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un mail de refus qui arrive dix minutes après ta candidature donne l'impression qu'un robot a lu ton CV et l'a jeté. En général, c'est plus simple que ça : l'une de tes réponses au formulaire de candidature correspondait à une règle fixée à l'avance par l'employeur.",
  top: {
    kind: "checklist",
    title: "Avant de cliquer sur Postuler",
    intro:
      "Voici les questions le plus souvent réglées pour écarter automatiquement. Compare chacune à l'offre avant de commencer le formulaire.",
    items: [
      "Autorisation de travail : as-tu le droit de travailler dans le pays du poste, et auras-tu besoin d'un visa, maintenant ou plus tard ?",
      "Lieu : peux-tu travailler depuis le lieu du poste, déménager, ou venir sur site les jours demandés ?",
      "Années : as-tu les années d'expérience que l'offre exige, dans la compétence qu'elle nomme ?",
      "Diplôme réglementé ou habilitation : le poste en exige-t-il un que tu as dès maintenant, dans ce pays ?",
      "Diplôme : un diplôme est-il exigé, ou l'offre dit-elle « ou expérience équivalente » ?",
      "Horaires : peux-tu assurer les horaires, les week-ends, les astreintes ou les déplacements décrits ?",
      "Date de prise de poste : peux-tu commencer quand ils en ont besoin, compte tenu de ton préavis ?",
      "Salaire : si le formulaire demande tes prétentions, la fourchette affichée te convient-elle ?",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "En bref : ce sont souvent tes réponses au formulaire",
      blocks: [
        {
          type: "p",
          text: "La plupart des logiciels de recrutement (ATS) permettent à l'employeur de marquer certaines questions du formulaire comme **questions éliminatoires** (on parle aussi de questions de présélection). Choisis la réponse marquée, et le logiciel te refuse dès l'envoi. Personne ne lit ton CV avant.",
        },
        {
          type: "p",
          text: `Ça arrive souvent. Dans une enquête de JobAssist auprès de près de 7 000 adultes aux États-Unis, au Royaume-Uni, au Canada et en Australie, [rapportée par HR Dive](${HR_DIVE}) (en anglais) en novembre 2026, près de la moitié des personnes ayant postulé à un emploi dans l'année disaient avoir été refusées dans les dix minutes suivant leur candidature.`,
        },
      ],
    },
    {
      id: "what-they-look-like",
      title: "À quoi ressemblent les questions éliminatoires",
      blocks: [
        {
          type: "p",
          text: "Ce sont presque toujours des questions oui/non ou à liste de choix, parce qu'un logiciel les vérifie facilement. En voici de typiques (exemples inventés, formulés comme sur de vrais formulaires) :",
        },
        {
          type: "ul",
          items: [
            "« Êtes-vous autorisé(e) à travailler en France ? »",
            "« Aurez-vous besoin, maintenant ou à l'avenir, d'un parrainage pour un visa de travail ? »",
            "« Avez-vous au moins 3 ans d'expérience en administration Salesforce ? »",
            "« Pouvez-vous travailler sur site dans nos bureaux de Lyon trois jours par semaine ? »",
            "« Êtes-vous titulaire du diplôme d'État d'infirmier ? »",
            "« Êtes-vous disponible le week-end ? »",
            "« Quel est votre plus haut niveau de diplôme ? »",
          ],
        },
        {
          type: "p",
          text: "Un champ de texte libre (« Pourquoi ce poste vous intéresse-t-il ? ») est rarement éliminatoire, car il n'y a pas de réponse unique à comparer. C'est une personne qui le lit, s'il est lu.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Les règles éliminatoires dans chaque logiciel",
      blocks: [
        {
          type: "p",
          text: "Voici ce que disent les éditeurs des logiciels courants dans leurs propres pages d'aide. Chaque employeur décide d'activer ou non ces règles : prends ce tableau comme ce qui est possible, pas comme ce que fait chaque entreprise.",
        },
        {
          type: "table",
          caption:
            "Refus automatique sur réponses au formulaire, d'après la doc de chaque éditeur (en anglais)",
          head: ["Logiciel", "Ce que dit sa documentation", "Source"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "L'employeur peut rejeter automatiquement certaines réponses aux questions oui/non et à liste de choix.",
              `[Aide Greenhouse](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "L'employeur peut créer des règles qui refusent automatiquement des candidats, par exemple ceux qui n'ont pas le droit de travailler dans le pays du poste.",
              `[Doc Workday](${WORKDAY_RULES})`,
            ],
            [
              `[Ashby](${atsPath("ashby")})`,
              "Des règles peuvent rejeter une candidature dès son envoi, selon ses réponses, et le mail peut être retenu plusieurs jours.",
              `[Doc Ashby](${ASHBY_AUTO_REJECT})`,
            ],
            [
              `[iCIMS](${atsPath("icims")})`,
              "L'employeur peut ajouter des questions éliminatoires qui écartent des candidats dès qu'ils postulent.",
              `[iCIMS](${ICIMS_KNOCKOUT})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "Les questions de disqualification sont obligatoires, et les réponses peuvent te disqualifier automatiquement.",
              `[Doc Oracle](${TALEO_DISQUALIFY})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "Une mauvaise réponse à une question éliminatoire te rejette automatiquement, et les questions notées peuvent avoir un score minimum.",
              `[Note SAP](${SAP_DISQUALIFY})`,
            ],
            [
              `[SmartRecruiters](${atsPath("smartrecruiters")})`,
              "Toute question oui/non ou à liste déroulante peut être éliminatoire. Par défaut, le mail de refus part une heure plus tard.",
              `[SAP Learning](${SMARTRECRUITERS_KNOCKOUT})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Les questions éliminatoires sont uniquement oui/non. La réponse éliminatoire te disqualifie, sans que tu sois prévenu.",
              `[Aide Workable](${WORKABLE_KNOCKOUT})`,
            ],
            [
              `[BambooHR](${atsPath("bamboohr")})`,
              "Une question oui/non peut être réglée pour te disqualifier automatiquement.",
              `[Aide BambooHR](${BAMBOOHR_DISQUALIFY})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Les questions éliminatoires disqualifient automatiquement la mauvaise réponse et peuvent aussi envoyer le mail de refus.",
              `[Aide Recruitee](${RECRUITEE_KNOCKOUT})`,
            ],
          ],
        },
        {
          type: "note",
          text: "Regarde les délais. Certains logiciels envoient le refus en quelques minutes, d'autres attendent une heure, Ashby peut le retenir plusieurs jours, et Workable peut ne rien te dire du tout. Un refus lent peut quand même être automatique.",
        },
      ],
    },
    {
      id: "other-reasons",
      title: "Les autres raisons d'un refus rapide",
      blocks: [
        {
          type: "ul",
          items: [
            "**Le poste était déjà pourvu** ou gelé, et l'annonce est restée en ligne. Certaines équipes ferment toutes les candidatures restantes d'un coup.",
            "**Tu avais déjà postulé à la même offre.** Certains logiciels signalent une candidature en double, et le recruteur peut fermer la nouvelle.",
            "**Ton lieu ne correspondait pas.** Une adresse hors de la zone de recrutement peut être écartée en quelques secondes par un recruteur, même sans règle.",
            "**Un recruteur a été rapide.** Un recruteur qui traite une pile repère un décalage évident en quelques secondes.",
          ],
        },
      ],
    },
    {
      id: "not-a-robot",
      title: "Ce qui ne se passe probablement pas",
      blocks: [
        {
          type: "p",
          text: "L'idée répandue veut qu'un logiciel note chaque CV et en jette la plupart avant qu'une personne ne les voie. Ce n'est pas ce que décrit la documentation des éditeurs. Les fonctions d'IA qu'ils documentent classent, étiquettent ou trient les candidats pour qu'un recruteur les lise ; les refus automatiques qu'ils documentent viennent de règles sur les réponses au formulaire.",
        },
        {
          type: "p",
          text: `Greenhouse, par exemple, explique que son Talent Matching classe chaque candidat de Strong match à Limited match et ne fait jamais avancer ni ne rejette personne de lui-même ([aide Greenhouse](${GREENHOUSE_MATCHING}), en anglais). Ton CV reste très important, parce qu'il décide qui est lu en premier. Il est simplement rarement la cause d'un refus qui arrive en quelques minutes.`,
        },
      ],
    },
    {
      id: "answer-truthfully",
      title: "Réponds honnêtement, et toujours de la même façon",
      blocks: [
        {
          type: "p",
          text: "Il est tentant de cliquer « oui » pour franchir la barrière. Ne le fais pas. Tes réponses restent dans ton dossier chez cet employeur, les recruteurs les lisent en ouvrant ta candidature, et elles sont revérifiées au moment de l'offre. Une fausse réponse sur l'autorisation de travail ou un diplôme réglementé peut faire retirer une offre après ta démission.",
        },
        {
          type: "p",
          text: "La cohérence compte aussi. Si tu postules à plusieurs offres dans la même entreprise, le recruteur peut les voir côte à côte. Écris une fois tes réponses types (droit de travailler, préavis, fourchette de salaire, mobilité géographique) et réutilise-les.",
        },
        {
          type: "p",
          text: `Otto pour Chrome peut s'en charger. Avec ${PLANS.pro.name}, Remplir avec Otto remplit les formulaires Greenhouse, Lever, Ashby et Workday à partir de ton CV et de tes réponses enregistrées, te laisse les questions d'auto-identification et de consentement, et ne clique jamais sur Envoyer ([voir les offres](/pricing)).`,
        },
      ],
    },
    {
      id: "check-the-must-haves",
      title: "Vérifie les exigences clés avant de remplir le formulaire",
      blocks: [
        {
          type: "p",
          text: "Lis l'offre comme un recruteur : repère les lignes qui disent requis, exigé, minimum ou indispensable, et compare chacune à ta situation réelle. Si l'une d'elles est un non ferme (un diplôme réglementé que tu n'as pas, un pays où tu ne peux pas travailler), le formulaire te refusera probablement, et ton temps sera mieux employé sur l'offre suivante.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre. Il liste les compétences citées par l'offre et celles que ton CV montre, pour repérer une exigence manquante avant de commencer le formulaire.",
        },
        {
          type: "p",
          text: `Si ce qui manque, ce sont des années d'expérience, lis [poste junior mais expérience exigée](${blogPath("entry-level-jobs-requiring-experience")}) pour savoir à quel point ce chiffre est ferme en général.`,
        },
      ],
    },
    {
      id: "rejected-anyway",
      title: "Refusé quand même ? Que faire ensuite",
      blocks: [
        {
          type: "ol",
          items: [
            "**Vérifie tes réponses.** La plupart des logiciels montrent une copie de ta candidature. Si tu as choisi la mauvaise réponse par erreur (un « Non » à l'autorisation de travail au lieu de « Oui »), contacte le recruteur une fois, explique, et demande si ta candidature peut être réexaminée.",
            "**Ne repostule pas avec d'autres réponses.** Le recruteur voit souvent les deux candidatures, et une réponse modifiée fait plus mauvais effet que le non d'origine.",
            "**Cherche d'autres offres dans la même entreprise.** Une question éliminatoire sur un poste ne bloque pas les autres, sauf si la raison (comme le droit de travailler) s'applique à tous.",
            "**Note la raison.** Si la même question t'élimine à chaque fois, ajuste ta recherche : d'autres lieux, du télétravail, ou des postes qui n'exigent pas ce diplôme.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Pourquoi ai-je été refusé quelques minutes après avoir postulé ?",
      answer:
        "Le plus souvent, l'une de tes réponses au formulaire correspondait à une règle éliminatoire fixée par l'employeur, sur l'autorisation de travail, le lieu ou les années d'expérience. Plus rarement, le poste était déjà pourvu ou un recruteur t'a écarté rapidement.",
    },
    {
      question: "Un mail de refus instantané est-il automatique ?",
      answer:
        "En général, oui. Des logiciels comme Greenhouse, SmartRecruiters et Recruitee peuvent envoyer le refus automatiquement quand une réponse correspond à une règle éliminatoire. Certains l'envoient tout de suite, d'autres attendent une heure, d'autres le retiennent plusieurs jours.",
    },
    {
      question: "Puis-je repostuler après un refus sur question éliminatoire ?",
      answer:
        "Tu peux postuler à d'autres offres de la même entreprise. Repostuler à la même offre avec d'autres réponses est une mauvaise idée : le recruteur peut voir les deux, et les réponses restent dans ton dossier.",
    },
    {
      question: "L'IA rejette-t-elle les CV automatiquement ?",
      answer:
        "Pas comme on le craint. Les fonctions d'IA documentées par les grands logiciels classent ou étiquettent les candidats pour un recruteur. Les refus automatiques qu'ils documentent viennent de règles sur les réponses au formulaire.",
    },
    {
      question: "Faut-il répondre « oui » pour franchir une question éliminatoire ?",
      answer:
        "Non. Les réponses sont revérifiées plus tard, et une fausse réponse sur l'autorisation de travail, un diplôme réglementé ou un diplôme exigé peut te coûter l'offre après l'avoir acceptée.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "entry-level-jobs-requiring-experience",
    "tailor-resume-with-chatgpt",
  ],
};

export default article;
