import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const TALEO_STATUSES =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html";
const TALEO_COMPLETED =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html";
const TALEO_PRESCREENING =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html";
const SAP_LABELS = "https://userapps.support.sap.com/sap/support/knowledge/en/2536174";
const SAP_DISQUALIFIER = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const GREENHOUSE_INQUIRIES =
  "https://support.greenhouse.io/hc/en-us/articles/360037854231-Candidate-inquiries-about-application-status";
const GREENHOUSE_TRACKING =
  "https://support.greenhouse.io/hc/en-us/articles/35745912017435-MyGreenhouse-Application-Tracking";
const GREENHOUSE_PLAN =
  "https://support.greenhouse.io/hc/en-us/articles/115002194903-Interview-plan-overview";
const ICIMS_HELP = "https://team.icims.com/jobseekerhelp";
const ICIMS_AUTOMATION = "https://www.icims.com/blog/recruiting-process-automation/";
const LEVER_AI = "https://www.lever.co/ai-features";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ASHBY_SPAM = "https://docs.ashbyhq.com/job-board-application-spam-protection";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";

const article: BlogArticle = {
  slug: "greenhouse-icims-taleo-application-status",
  title: "Statut de candidature Greenhouse, iCIMS, Taleo : décodé",
  crumb: "Statuts de candidature",
  description:
    "Le sens des statuts de candidature Greenhouse, iCIMS, Taleo, SuccessFactors, Lever et Ashby, d'après leurs éditeurs, et que faire à chaque étape.",
  topic: "Candidatures",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "La plupart des statuts de candidature disent où se trouve ton dossier, pas ce qui a été décidé. Chaque employeur nomme ses propres étapes : la même étiquette peut donc vouloir dire deux choses différentes dans deux entreprises. Voici ce que dit la documentation de chaque logiciel, et quoi faire ensuite.",
  top: {
    kind: "checklist",
    title: "Sur quel logiciel de recrutement est cette offre ?",
    intro:
      "Regarde l'adresse de la page de candidature elle-même, pas celle de la page carrières de l'entreprise. La première correspondance te donne le logiciel.",
    items: [
      "boards.greenhouse.io ou job-boards.greenhouse.io : Greenhouse",
      "jobs.lever.co : Lever",
      "jobs.ashbyhq.com : Ashby",
      "myworkdayjobs.com : Workday",
      "icims.com n'importe où dans l'adresse : iCIMS",
      "taleo.net : Oracle Taleo",
      "successfactors.com ou successfactors.eu : SAP SuccessFactors",
      "Toujours un doute ? Le bas du formulaire ou la politique de confidentialité nomme souvent le logiciel.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "En bref : un statut, c'est l'étiquette de l'employeur",
      blocks: [
        {
          type: "p",
          text: `Les logiciels de recrutement (ATS) laissent chaque employeur choisir les mots que tu vois. La documentation de Taleo indique que les administrateurs peuvent personnaliser les statuts affichés aux candidats ([doc Oracle](${TALEO_STATUSES}), en anglais). SAP SuccessFactors garde une étiquette interne et une étiquette candidat distincte pour chaque statut ([note SAP](${SAP_LABELS}), en anglais). Et les éditeurs eux-mêmes ne t'en diront pas plus :`,
        },
        {
          type: "ul",
          items: [
            `Greenhouse se présente comme un simple sous-traitant qui traite les candidatures et ne communique le statut d'aucune d'entre elles : il te renvoie vers l'entreprise ([centre d'aide Greenhouse](${GREENHOUSE_INQUIRIES}), en anglais).`,
            `iCIMS indique que tu peux suivre ton statut dans ton espace candidat, et que les questions à son sujet vont à l'entreprise à laquelle tu as postulé ([aide candidats iCIMS](${ICIMS_HELP}), en anglais).`,
          ],
        },
        {
          type: "p",
          text: "Lis donc un statut comme « où en est mon dossier », et un mail écrit par une personne comme la vraie nouvelle.",
        },
        {
          type: "note",
          text: "Sur un site carrières en français, les étiquettes peuvent être traduites (« En cours d'examen », « Candidature envoyée »…). Le principe reste le même : c'est le mot choisi par l'employeur.",
        },
      ],
    },
    {
      id: "status-table",
      title: "Ce que veut dire chaque statut, logiciel par logiciel",
      blocks: [
        {
          type: "table",
          caption: "Le sens de chaque statut, d'après l'éditeur quand il le précise",
          head: ["Logiciel", "Statut affiché", "Ce que ça veut dire", "Que faire"],
          rows: [
            [
              "Greenhouse",
              "Active (dans MyGreenhouse)",
              "Ta candidature est ouverte. Toute candidature commence comme active.",
              "Attendre environ deux semaines, puis relancer",
            ],
            [
              "Greenhouse",
              "Inactive (dans MyGreenhouse)",
              "Avec les statuts activés, elle devient inactive après l'envoi d'un mail de refus, ou quatre jours après la date du refus si aucun mail n'est parti.",
              "Passer à autre chose ; demander un retour seulement après un entretien",
            ],
            [
              "iCIMS",
              "Under Review, Under Consideration, In Progress",
              "Des étiquettes que l'employeur a choisies pour ses propres étapes. Elles ne confirment pas qu'une personne a lu ton dossier.",
              "Relancer au bout d'environ deux semaines",
            ],
            [
              "Taleo",
              "Draft (brouillon)",
              "Tu as commencé la candidature sans l'envoyer.",
              "La terminer et l'envoyer, sinon elle ne compte pas",
            ],
            [
              "Taleo",
              "Complete ou Completed",
              "Tu as rempli la candidature et cliqué sur Envoyer. Ça ne dit rien d'un examen ni d'une décision.",
              "Noter la date et attendre",
            ],
            [
              "Taleo",
              "Withdrawn (retirée)",
              "Tu as retiré ta candidature.",
              "Repostuler seulement si l'offre est encore ouverte",
            ],
            [
              "SuccessFactors",
              "L'étiquette de l'employeur",
              "Chaque statut a une étiquette candidat rédigée par l'employeur, distincte de celle que voient les recruteurs.",
              "Le lire comme sur iCIMS : une étape, pas une décision",
            ],
            [
              "Lever, Ashby",
              "En général, aucun",
              "Nous n'avons trouvé aucune page de statut candidat dans leur documentation publique : tes mails font office de statut.",
              "Surveiller ta boîte de réception et tes spams",
            ],
          ],
        },
        {
          type: "p",
          text: `Sources (en anglais) : [suivi des candidatures MyGreenhouse](${GREENHOUSE_TRACKING}), [statuts de candidature Oracle Taleo](${TALEO_STATUSES}), [Oracle : ce qu'est une candidature complétée](${TALEO_COMPLETED}).`,
        },
      ],
    },
    {
      id: "greenhouse",
      title: "Greenhouse : Application Review et MyGreenhouse",
      blocks: [
        {
          type: "p",
          text: `Chaque offre sur Greenhouse commence par une étape Application Review et se termine par une étape Offer ; les étapes intermédiaires dépendent de l'employeur ([centre d'aide Greenhouse](${GREENHOUSE_PLAN}), en anglais). C'est en Application Review que les recruteurs trient les candidats, et c'est aussi là que des règles automatiques peuvent faire avancer ou écarter une candidature.`,
        },
        {
          type: "p",
          text: "Si tu as postulé via une page d'offres Greenhouse, un compte MyGreenhouse gratuit regroupe tes candidatures. D'après Greenhouse, une candidature apparaît comme active par défaut et devient inactive après un refus, sans que le candidat en soit averti. Une candidature inactive sans aucun mail veut donc souvent dire que l'employeur l'a close.",
        },
        {
          type: "p",
          text: `Pour savoir comment Greenhouse lit et recherche les CV, vois notre [guide Greenhouse](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "icims",
      title: "iCIMS : Under Review, Under Consideration et les autres",
      blocks: [
        {
          type: "p",
          text: "iCIMS ne publie pas de liste unique de statuts candidats, car chaque employeur définit les siens. Les pages qui affirment que « Under Consideration » vient toujours avant ou après « Under Review » devinent : l'ordre dépend de la façon dont l'entreprise a construit ses étapes.",
        },
        {
          type: "ul",
          items: [
            "**Ce qui est sûr :** le statut a changé, donc quelqu'un ou quelque chose a déplacé ta candidature.",
            "**Ce qui ne l'est pas :** qu'un recruteur l'a lue, ou qu'une décision approche.",
            `**Ce qui aide :** les employeurs sur iCIMS peuvent ajouter des questions éliminatoires qui écartent des candidats dès l'envoi ([blog iCIMS](${ICIMS_AUTOMATION}), en anglais). Si un refus arrive très vite, regarde d'abord tes réponses au formulaire.`,
          ],
        },
        {
          type: "p",
          text: `Vois le [guide iCIMS](${atsPath("icims")}) pour le reste de ce que documente iCIMS.`,
        },
      ],
    },
    {
      id: "taleo",
      title: "Taleo : ce que « Completed » veut dire, et ne veut pas dire",
      blocks: [
        {
          type: "p",
          text: `Oracle définit une candidature complétée comme une candidature que le candidat a terminée en cliquant sur Envoyer ([doc Oracle](${TALEO_COMPLETED}), en anglais). C'est tout. Ce n'est ni le signe que le poste est pourvu, ni celui d'un refus.`,
        },
        {
          type: "p",
          text: `Deux points comptent plus que le statut sur Taleo. Les questions éliminatoires sont obligatoires, et tes réponses peuvent t'écarter automatiquement. Les employeurs peuvent aussi marquer des compétences et des questions comme obligatoires, et les recruteurs peuvent n'afficher que les candidats qui les remplissent toutes ([doc Oracle](${TALEO_PRESCREENING}), en anglais).`,
        },
        {
          type: "p",
          text: `Plus de détails dans notre [guide Taleo](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "successfactors-lever-ashby",
      title: "SuccessFactors, Lever et Ashby",
      blocks: [
        {
          type: "ul",
          items: [
            `**SAP SuccessFactors :** le statut affiché est l'étiquette candidat rédigée par l'employeur. Une mauvaise réponse à une question éliminatoire te rejette automatiquement, et l'employeur peut fixer un score minimum sur les questions notées ([note SAP](${SAP_DISQUALIFIER}), en anglais). Vois le [guide SuccessFactors](${atsPath("successfactors")}).`,
            `**Lever :** les recruteurs peuvent voir un indice Talent Fit qui mesure la proximité entre tes compétences et l'offre, et Lever précise que la décision finale revient aux recruteurs ([Lever](${LEVER_AI}), en anglais). Vois le [guide Lever](${atsPath("lever")}).`,
            `**Ashby :** l'employeur peut créer des règles qui rejettent une candidature automatiquement à l'envoi, selon les réponses au formulaire, et le mail de refus peut être retenu plusieurs jours ([doc Ashby](${ASHBY_AUTO_REJECT}), en anglais). Vois le [guide Ashby](${atsPath("ashby")}).`,
          ],
        },
        {
          type: "note",
          text: `**« Flagged as spam » sur Ashby.** Ashby peut vérifier si un formulaire de candidature a été envoyé par une personne ou par un robot, et sa documentation prévient qu'un réglage trop strict peut faire rejeter des candidatures de vrais candidats ([doc Ashby](${ASHBY_SPAM}), en anglais). Si un formulaire ne passe pas, réessaie plus tard ; s'il bloque encore, écris au recruteur de l'entreprise avec le lien de l'offre.`,
        },
      ],
    },
    {
      id: "silent-rejections",
      title: "Pourquoi le mail de refus arrive tard, ou jamais",
      blocks: [
        {
          type: "p",
          text: `Le silence ne veut pas toujours dire que tu es encore en course. Ashby permet de retenir les mails de refus plusieurs jours, les réponses éliminatoires de Workable t'écartent sans te prévenir ([centre d'aide Workable](${WORKABLE_KNOCKOUT}), en anglais), et quand un employeur active les statuts MyGreenhouse, Greenhouse passe une candidature en inactive quatre jours après un refus, même sans mail. Beaucoup d'employeurs n'envoient jamais de refus.`,
        },
        {
          type: "p",
          text: `Workday a ses propres statuts : vois [les statuts de candidature Workday](${blogPath("workday-application-status")}). Pour tous les logiciels, la [page des logiciels de recrutement](${SEO_PATHS.ats}) résume ce que documente chaque éditeur.`,
        },
      ],
    },
    {
      id: "what-to-do",
      title: "Que faire à chaque statut",
      blocks: [
        {
          type: "ol",
          items: [
            "**Submitted, Complete ou Active :** note la date. Ne relance pas encore.",
            `**Toujours pareil au bout d'environ deux semaines :** envoie une courte relance au recruteur. Prends un de ces [modèles de mail de relance](${blogPath("follow-up-email-after-applying")}).`,
            "**Un changement de statut après un entretien :** si personne ne t'a écrit, demande où en sont les choses à la personne qui a organisé l'entretien.",
            "**Inactive, Not selected ou Rejected :** passe à autre chose. Si tu as eu un entretien, une demande de retour polie en une ligne est tout à fait acceptable.",
            "**Aucun changement après un mois et pas de réponse à ta relance :** considère le dossier comme clos et consacre ton temps aux offres plus récentes.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Garde tous tes statuts au même endroit",
      blocks: [
        {
          type: "p",
          text: `Chaque employeur est un compte à part, même sur le même logiciel : tes statuts finissent éparpillés entre une dizaine d'identifiants. Tiens une seule liste avec l'entreprise, le lien de l'offre, le logiciel, la date de candidature et le dernier statut. Un [modèle de suivi sur Google Sheets](${blogPath("job-application-tracker-google-sheets")}) suffit.`,
        },
        {
          type: "p",
          text: `Le [suivi de candidatures](${SEO_PATHS.applicationTracker}) d'Otto garde ${TRACKER_LIMITS.free} candidature avec un rappel de relance sur un compte gratuit. ${PLANS.pro.name} en suit jusqu'à ${TRACKER_LIMITS.pro.toLocaleString("fr")} et met chacune à jour à partir de tes mails de recrutement : un mail de refus change le statut pour toi.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Que veut dire « Under Consideration » sur iCIMS ?",
      answer:
        "C'est une étiquette que l'employeur a choisie pour l'une de ses étapes. Ta candidature est toujours ouverte, mais rien ne confirme qu'une personne l'a lue. Si rien ne bouge pendant environ deux semaines, relance le recruteur.",
    },
    {
      question: "« Submission status: Completed » sur Taleo, est-ce un refus ?",
      answer:
        "Non. La documentation d'Oracle définit une candidature complétée comme une candidature que tu as terminée en cliquant sur Envoyer. Ça ne dit rien d'un examen ni d'une décision.",
    },
    {
      question: "Greenhouse peut-il me donner le statut de ma candidature ?",
      answer:
        "Non. Greenhouse traite les candidatures pour le compte des employeurs et ne communique aucun statut : contacte l'entreprise. Si tu as postulé via une page d'offres Greenhouse, MyGreenhouse indique si chaque candidature est active ou inactive.",
    },
    {
      question: "Pourquoi mon statut a-t-il changé sans aucun mail ?",
      answer:
        "Beaucoup de logiciels changent le statut avant d'envoyer un mail, ou à la place. Greenhouse, par exemple, ne prévient pas le candidat quand une candidature devient inactive. Prends le changement comme un indice et attends qu'une personne le confirme.",
    },
    {
      question: "Puis-je savoir si un recruteur a ouvert ma candidature ?",
      answer:
        "Pas avec les logiciels présentés ici. Aucune de leurs documentations publiques ne décrit une façon de montrer aux candidats qu'un recruteur a consulté leur dossier.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: ["workday-application-status", "follow-up-email-after-applying", "how-to-get-past-ats"],
};

export default article;
