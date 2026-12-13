import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath } from "../../../paths";

const MONSTER_FOLLOW_UP =
  "https://www.monster.com/career-advice/article/job-application-process-following-up";
const GREENHOUSE_AFTER_APPLY =
  "https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job";
const INDEED_GHOST_JOBS = "https://www.indeed.com/news/releases/ghost-jobs-explained";

const article: BlogArticle = {
  slug: "follow-up-email-after-applying",
  title: "Mail de relance après une candidature : 3 modèles",
  crumb: "Mail de relance",
  description:
    "Trois modèles de mail de relance pour une candidature sans réponse, plus un message LinkedIn : quand envoyer chacun, à qui, et ce qu'il ne faut pas écrire.",
  topic: "Candidatures",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Sans nouvelles, attends environ deux semaines après une candidature spontanée ou via un site d'emploi (environ une semaine après une cooptation), puis envoie un mail court au recruteur ou au manager qui recrute. Voici trois mails, pour la première relance, la deuxième et la clôture, plus un message LinkedIn.",
  top: {
    kind: "template",
    title: "Trois mails de relance et un message LinkedIn",
    intro:
      "Copie celui qui convient, remplis les crochets et garde-le aussi court. N'envoie chacun qu'une seule fois.",
    parts: [
      {
        label: "Objet du mail 1",
        hint: "Environ 1 à 2 semaines après ta candidature",
        text: "Relance : candidature au poste de [intitulé du poste], [ton nom]",
      },
      {
        label: "Mail 1",
        hint: "La première relance",
        text: "Bonjour [nom], j'ai postulé au poste de [intitulé du poste] le [date] et je me permets de revenir vers vous pour connaître le calendrier du recrutement. Le poste m'intéresse toujours beaucoup, en particulier [un point précis de l'offre ou de l'équipe]. Dans mon poste actuel, [un résultat qui répond à l'exigence principale de l'offre]. Je peux vous transmettre tout élément utile. Cordialement, [ton nom] [téléphone]",
      },
      {
        label: "Objet du mail 2",
        hint: "Environ 2 à 3 semaines après le premier",
        text: "Re : candidature au poste de [intitulé du poste]",
      },
      {
        label: "Mail 2",
        hint: "Réponds dans le même fil, avec un élément nouveau",
        text: "Bonjour [nom], je reviens brièvement vers vous au sujet de ma candidature au poste de [intitulé du poste]. Depuis mon dernier message, [un élément nouveau et pertinent : un projet terminé, une certification, un lien vers un travail]. Si le poste est toujours ouvert, je serais ravi(e) d'en parler quelques minutes. Merci encore, [ton nom]",
      },
      {
        label: "Objet du mail 3",
        hint: "Ton dernier message pour ce poste",
        text: "Clôture : candidature au poste de [intitulé du poste]",
      },
      {
        label: "Mail 3",
        hint: "Poli, et laisse la porte ouverte",
        text: "Bonjour [nom], sans nouvelles concernant le poste de [intitulé du poste], je suppose que le recrutement a avancé sans moi. Je reste intéressé(e) par des postes similaires dans [équipe ou entreprise] et je garderai un œil sur votre page carrières. Bien cordialement, [ton nom]",
      },
      {
        label: "Message LinkedIn",
        hint: "Court, joint à la demande de connexion",
        text: "Bonjour [nom], j'ai récemment postulé au poste de [intitulé du poste] dans votre équipe. Je travaille depuis [durée] sur [la compétence clé du poste], et dernièrement [un résultat]. Je serais ravi(e) d'échanger. [ton nom]",
      },
    ],
  },
  sections: [
    {
      id: "when-to-send",
      title: "Quand envoyer chacun",
      blocks: [
        {
          type: "p",
          text: `Les sites d'emploi s'accordent à peu près sur le calendrier. Monster conseille de relancer environ une semaine après une candidature par cooptation et environ deux semaines après une candidature via un site d'emploi, puis d'attendre encore une à deux semaines avant d'écrire de nouveau ([Monster](${MONSTER_FOLLOW_UP}), en anglais). Si l'offre ou le mail de confirmation donne un délai, attends qu'il soit passé.`,
        },
        {
          type: "table",
          caption: "Un calendrier de relance simple",
          head: ["Quand", "Quoi envoyer", "Pourquoi"],
          rows: [
            [
              "Jour 0",
              "Rien, ou un mot bref au manager qui recrute si tu le trouves",
              "Postuler tôt compte plus que relancer tôt",
            ],
            ["Vers le jour 7 à 14", "Mail 1", "Assez de temps pour un premier tri"],
            [
              "Vers le jour 21 à 30",
              "Mail 2, dans le même fil",
              "Il apporte du nouveau au lieu de te répéter",
            ],
            ["Ensuite", "Mail 3, une fois", "Tu clos poliment, puis tu passes à autre chose"],
          ],
        },
        {
          type: "p",
          text: `Pourquoi pas plus tôt ? Greenhouse indique que la plupart des recruteurs examinent les candidatures dans leur ordre d'arrivée ([blog Greenhouse](${GREENHOUSE_AFTER_APPLY}), en anglais) : la première semaine, ta candidature est sans doute encore dans la file.`,
        },
      ],
    },
    {
      id: "who-to-send-it-to",
      title: "À qui l'envoyer",
      blocks: [
        {
          type: "ol",
          items: [
            "**Le recruteur nommé dans l'offre** ou dans ton mail de confirmation. C'est le meilleur choix quand il existe.",
            "**Le manager de l'équipe**, si l'offre nomme l'équipe et que tu trouves qui la dirige sur le site de l'entreprise ou sur LinkedIn.",
            "**Une adresse générique de recrutement**, en dernier recours. Mets l'intitulé du poste et sa référence, s'il y en a une, dans l'objet.",
          ],
        },
        {
          type: "p",
          text: "Écris à une seule personne à la fois. Le même mail envoyé à cinq personnes de l'entreprise fait du bruit, et elles risquent d'en parler entre elles.",
        },
      ],
    },
    {
      id: "what-never-to-write",
      title: "Ce qu'il ne faut jamais écrire",
      blocks: [
        {
          type: "ul",
          items: [
            "**« Je voulais juste savoir si vous aviez bien reçu ma candidature. »** Ils l'ont reçue. Dis plutôt pourquoi tu corresponds au poste.",
            "**La culpabilisation ou la pression :** « J'attends depuis trois semaines » ou « Il me faut une réponse avant vendredi ». Si tu as une vraie échéance, comme une autre offre, dis-le clairement et aimablement.",
            "**Tout ton CV une deuxième fois.** Un seul résultat lié au poste suffit.",
            "**Un long message.** S'il faut faire défiler sur un téléphone pour le lire, raccourcis-le.",
            "**Des relances quotidiennes ou hebdomadaires.** Deux relances et une clôture, c'est largement assez.",
          ],
        },
      ],
    },
    {
      id: "why-silence-is-normal",
      title: "Pourquoi le silence est normal",
      blocks: [
        {
          type: "p",
          text: `Le silence n'a en général rien de personnel. Indeed cite des raisons courantes pour lesquelles les employeurs ne répondent plus : trop de candidatures, des calendriers de recrutement qui glissent, des budgets reportés et des projets qui changent ([Indeed](${INDEED_GHOST_JOBS}), en anglais). Certaines offres ne seront même jamais pourvues : vois [comment repérer une offre fantôme](${blogPath("is-it-a-ghost-job")}).`,
        },
        {
          type: "p",
          text: "Les refus aussi peuvent arriver tard, ou jamais. Certains logiciels de recrutement (ATS) permettent de retenir les mails de refus plusieurs jours, et beaucoup d'employeurs n'en envoient jamais.",
        },
      ],
    },
    {
      id: "check-the-status-first",
      title: "Regarde d'abord la page de statut",
      blocks: [
        {
          type: "p",
          text: `Avant d'écrire, consulte l'espace candidat de l'employeur s'il en a un. Un statut passé à Inactive ou Not selected t'évite un mail. Pour le sens de chaque étiquette, vois [les statuts de candidature Greenhouse, iCIMS et Taleo](${blogPath("greenhouse-icims-taleo-application-status")}) ou [les statuts de candidature Workday](${blogPath("workday-application-status")}).`,
        },
      ],
    },
    {
      id: "after-an-interview",
      title: "Après un entretien, c'est un autre mail",
      blocks: [
        {
          type: "p",
          text: `Ces modèles servent pour les candidatures restées sans réponse. Après un entretien, envoie plutôt un mail de remerciement dans la journée, puis relance si le délai annoncé est dépassé. L'outil gratuit de [mail de remerciement après un entretien](${SEO_PATHS.interviewEmail}) t'aide à écrire le premier.`,
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Garde tes relances sur une seule liste",
      blocks: [
        {
          type: "p",
          text: `Les relances ne marchent que si tu t'en souviens. Note chaque candidature avec sa date, son contact et le jour de la prochaine relance. Un [modèle de suivi sur Google Sheets](${blogPath("job-application-tracker-google-sheets")}) suffit.`,
        },
        {
          type: "p",
          text: `Le [suivi de candidatures](${SEO_PATHS.applicationTracker}) d'Otto suit ${TRACKER_LIMITS.free} candidature avec un rappel de relance sur un compte gratuit. ${PLANS.pro.name} en suit jusqu'à ${TRACKER_LIMITS.pro.toLocaleString("fr")} et met chacune à jour à partir de tes mails de recrutement, pour voir celles qui attendent encore une relance.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Combien de temps attendre avant de relancer une candidature ?",
      answer:
        "Environ deux semaines après une candidature via un site d'emploi et environ une semaine après une cooptation, sauf si l'offre ou le mail de confirmation donne un délai. Attends ensuite encore une à deux semaines avant une deuxième relance.",
    },
    {
      question: "Puis-je relancer si l'offre dit « ni appels ni mails » ?",
      answer:
        "Respecte-le. Suis la consigne pour les appels et l'adresse générique ; au plus, envoie un court message LinkedIn au recruteur.",
    },
    {
      question: "Relancer par mail ou par téléphone ?",
      answer:
        "Par mail. On peut y répondre quand on a un moment, et ton nom et l'intitulé du poste restent par écrit. N'appelle que si l'offre t'y invite.",
    },
    {
      question: "Combien de fois relancer ?",
      answer:
        "Deux relances et une clôture polie, au maximum. Ensuite, consacre ton temps à des offres plus récentes.",
    },
    {
      question: "Quel objet mettre ?",
      answer:
        "Quelque chose qu'un recruteur peut classer en une seconde : « Relance : candidature au poste de [intitulé du poste], [ton nom] ». Ajoute la référence de l'offre si elle en a une.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "greenhouse-icims-taleo-application-status",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
