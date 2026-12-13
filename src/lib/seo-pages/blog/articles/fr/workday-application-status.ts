import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, atsPath, blogPath } from "../../../paths";

const UW_STATUSES = "https://www.washington.edu/jobs/after-applying/";
const UW_MADISON_VIEW =
  "https://hr.wisc.edu/hr-guides/for-hr-professionals/candidate-view-by-job-application-status/";
const UW_PROCESS =
  "https://hr.uw.edu/talent/hiring-process/workday-recruiting-job-aids/job-application-business-process/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";
const WORKDAY_KNOCKOUT =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";

const article: BlogArticle = {
  slug: "workday-application-status",
  title: "Statuts de candidature Workday : ce qu'ils veulent dire",
  crumb: "Statuts Workday",
  description:
    "Ce que veulent dire les statuts Workday comme Submitted, In Process ou No Longer Under Consideration, sources à l'appui, et quoi faire à chaque étape.",
  topic: "Candidatures",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Un statut Workday montre où en est ta candidature dans le processus d'un employeur. Il annonce rarement une décision, et chaque employeur choisit les mots que tu vois. Voici comment les lire, avec les guides de deux employeurs côte à côte.",
  top: {
    kind: "checklist",
    title: "Lis ton statut en 30 secondes",
    intro:
      "Les mots varient selon l'employeur (et selon la langue du site), alors rapproche le tien de la ligne la plus proche. Le tableau complet et les sources sont plus bas.",
    items: [
      "Submitted ou Received : elle est arrivée. Personne ne l'a encore déplacée. Attends.",
      "In Process, In Progress ou Under Review : elle est quelque part dans les étapes de l'employeur, avant ou après un entretien. Attends environ deux semaines, puis relance une fois.",
      "Under Consideration ou Sent to the hiring team : elle a passé le premier tri. Surveille tes e-mails et les tâches de ton espace candidat (Candidate Home).",
      "Interview, Assessment ou Offer : une personne s'en est occupée. Vérifie tes e-mails et toute tâche que le site te demande de terminer.",
      "Not Selected, No Longer Under Consideration, Completed ou Process Complete : ce poste est fermé pour toi. Postule à d'autres postes chez eux s'ils te correspondent.",
      "Withdrawn ou Withdrew : toi, ou quelqu'un en ton nom, a retiré la candidature.",
      "Absent ou vide : le poste a peut-être été annulé ou retiré. Regarde l'onglet Inactive avant de tirer des conclusions.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "En bref : même logiciel, mots différents",
      blocks: [
        {
          type: "p",
          text: "Workday est un logiciel que chaque employeur configure à sa façon. Chacun décide des étapes que suit un poste et de l'intitulé que tu vois à chaque étape. « In Process » dans une entreprise et « In Progress » dans une autre peuvent donc vouloir dire la même chose, et un seul intitulé peut couvrir plusieurs étapes. Sur un site Workday en français, tu verras parfois des traductions comme « En cours » : le principe reste le même.",
        },
        {
          type: "p",
          text: "Deux universités publiques américaines qui recrutent via Workday publient ce que voient leurs candidats. Côte à côte, elles montrent à quel point les mots diffèrent :",
        },
        {
          type: "table",
          caption: "Ce que voient les candidats chez deux employeurs qui utilisent Workday",
          head: ["Où tu en es", "University of Washington", "University of Wisconsin–Madison"],
          rows: [
            [
              "Tu viens de postuler",
              "In Progress (les RH vérifient les qualifications minimales)",
              "Submitted (l'étape Review)",
            ],
            [
              "Premier tri passé",
              "Sent to dept (le manager du poste l'a reçue)",
              "In Progress (toute étape active suivante, entretiens compris)",
            ],
            ["Refusé", "Not selected", "Completed, déplacée dans l'onglet Inactive"],
            ["Poste annulé", "Recruitment Canceled", "Completed, déplacée dans l'onglet Inactive"],
            ["Tu t'es retiré", "Withdrew", "Withdrew"],
          ],
        },
        {
          type: "p",
          text: `Sources, en anglais : [la page « after applying » de l'University of Washington](${UW_STATUSES}) et [le guide de UW–Madison sur ce que voient les candidats](${UW_MADISON_VIEW}). Note que « In Progress » veut dire « vient d'arriver » chez l'une et « premier tri passé » chez l'autre.`,
        },
      ],
    },
    {
      id: "status-decoder",
      title: "Les statuts Workday, un par un",
      blocks: [
        {
          type: "p",
          text: "Voici les intitulés sur lesquels on s'interroge le plus. Le mot « en général » compte vraiment dans ce tableau : c'est la configuration de ton employeur qui décide du sens exact.",
        },
        {
          type: "table",
          caption: "Les statuts Workday courants et quoi faire",
          head: ["Statut", "Ce qu'il veut dire en général", "Quoi faire maintenant"],
          rows: [
            [
              "Submitted, Application Received",
              "Ta candidature est arrivée et attend le premier examen.",
              "Rien pour l'instant. Termine les tâches listées dans Candidate Home.",
            ],
            [
              "In Process, In Progress",
              "Tu es dans une étape active. Chez certains employeurs, c'est le premier tri ; chez d'autres, ça couvre tout jusqu'à l'offre.",
              "Attends. Si deux semaines passent sans nouvelles, envoie une courte relance.",
            ],
            [
              "Under Review",
              "Quelqu'un examine les candidatures pour ce poste, souvent au regard des qualifications minimales.",
              "Attends. Vérifie que le téléphone et l'e-mail du compte sont corrects.",
            ],
            [
              "Under Consideration, Sent to dept",
              "Tu as passé le premier tri et l'équipe qui recrute voit ta candidature.",
              "Prépare-toi : relis l'offre et ton CV, et garde ton téléphone allumé.",
            ],
            [
              "Interview, Screen, Assessment",
              "Une personne t'a fait passer à cette étape. Les entretiens se fixent souvent par e-mail, hors de Workday.",
              "Vérifie ta boîte de réception, tes spams et les tâches dans Candidate Home.",
            ],
            [
              "Offer, Background Check, Ready for Hire",
              "Tu es à la fin du processus.",
              "Guette l'offre ou les formulaires, et réponds vite.",
            ],
            [
              "Not Selected, No Longer Under Consideration",
              "Tu n'es plus retenu pour ce poste. Ça peut arriver à n'importe quelle étape.",
              "Passe à autre chose, et postule à d'autres postes chez eux qui te correspondent.",
            ],
            [
              "Completed, Process Complete",
              "Le processus est terminé pour toi : refus, ou poste fermé ou annulé.",
              "Considère-le comme fermé, sauf si un e-mail dit le contraire.",
            ],
            [
              "Withdrawn, Withdrew",
              "La candidature a été retirée, en général par toi.",
              "Si ce n'est pas toi, contacte le recruteur.",
            ],
            [
              "Vide ou absent",
              "Le poste a sans doute été fermé, annulé ou retiré.",
              "Regarde l'onglet Inactive, puis considère-le comme fermé.",
            ],
          ],
        },
        {
          type: "note",
          text: "Les grands employeurs publient souvent un court guide des statuts pour leurs candidats, comme les deux ci-dessus. Cherche le nom de l'entreprise avec « statut de candidature » ou « application status » avant de deviner.",
        },
      ],
    },
    {
      id: "in-process-after-interview",
      title: "« In Process » avant ou après un entretien",
      blocks: [
        {
          type: "p",
          text: "**Avant un entretien,** « In Process » veut en général dire que ta candidature est dans la pile en cours de tri. Rien n'est décidé.",
        },
        {
          type: "p",
          text: `**Après un entretien,** le même intitulé reste souvent en place pendant que l'équipe voit d'autres candidats, vérifie des références ou fait valider une offre. Chez UW–Madison, par exemple, toutes les étapes actives après le premier examen affichent le même « In Progress » aux candidats ([source](${UW_MADISON_VIEW}), en anglais). Un entretien, une prise de références et une offre en préparation se ressemblent tous de ton côté.`,
        },
        {
          type: "p",
          text: "Après un entretien, l'e-mail du recruteur t'en dit donc plus que le portail. S'il t'a donné une date de retour, attends le lendemain de cette date, puis relance une fois.",
        },
      ],
    },
    {
      id: "why-it-sits-still",
      title: "Pourquoi un statut peut rester figé des semaines",
      blocks: [
        {
          type: "ul",
          items: [
            "**C'est une personne qui le fait avancer, pas un minuteur.** L'intitulé change quand un recruteur te passe à l'étape suivante. S'il n'a pas ouvert le poste cette semaine, rien ne bouge.",
            `**Un changement ne t'envoie pas toujours de message.** Le guide de UW–Madison explique à son propre personnel que changer le statut d'un candidat, même pour le refuser ou fermer le poste, ne lui envoie rien sauf si on rédige un message ([source](${UW_MADISON_VIEW}), en anglais).`,
            "**Le poste reste ouvert pendant la collecte des candidatures.** Beaucoup d'équipes attendent d'avoir un lot avant de lire quoi que ce soit, donc les premiers candidats peuvent attendre le plus longtemps.",
            `**Les candidatures restantes sont fermées à la fin.** À l'University of Washington, les candidats encore en attente dans les deux premières étapes sont refusés automatiquement une semaine après qu'une personne atteint Ready for hire ([source](${UW_PROCESS}), en anglais). C'est une raison pour laquelle un « Not selected » peut arriver des semaines après ta candidature.`,
          ],
        },
      ],
    },
    {
      id: "process-complete",
      title: "Ce que veut dire « Process Complete » ou « Completed »",
      blocks: [
        {
          type: "p",
          text: "En général, que le processus est terminé pour toi. Chez UW–Madison, « Completed » couvre toutes les façons dont une candidature peut se terminer, sauf le retrait : tu as été refusé, ou le poste a été annulé. Le poste passe aussi dans ton onglet Inactive.",
        },
        {
          type: "p",
          text: "Si un e-mail l'accompagne, lis-le d'abord : « nous avons décidé de poursuivre avec d'autres candidats » est un non pour ce poste, alors que « ce poste a été annulé » veut dire que personne ne l'a obtenu. Ni l'un ni l'autre ne t'empêche de repostuler dans la même entreprise.",
        },
      ],
    },
    {
      id: "what-to-do-when",
      title: "Quoi faire à J+7, J+14 et J+30",
      blocks: [
        {
          type: "ol",
          items: [
            "**J+7 :** ne fais rien pour ce poste. Vérifie que tu as terminé toutes les tâches de Candidate Home, comme des formulaires ou un test. Continue de postuler ailleurs.",
            "**J+14 :** si le statut n'a pas bougé et que tu trouves un recruteur ou le manager du poste, envoie un court message avec l'intitulé du poste et la référence de l'offre (souvent affichée sous la forme R-quelque chose dans Candidate Home ou dans l'annonce).",
            "**J+30 :** considère-le comme un non dans ton organisation, même si le portail affiche encore In Process. S'ils reviennent vers toi, une bonne nouvelle reste une bonne nouvelle.",
          ],
        },
      ],
    },
    {
      id: "find-the-recruiter",
      title: "Comment trouver le recruteur d'une offre Workday",
      blocks: [
        {
          type: "ul",
          items: [
            "**Relis l'annonce.** Certaines indiquent le nom d'un recruteur ou une adresse d'équipe vers le bas.",
            "**Cherche sur LinkedIn** le nom de l'entreprise avec « recruteur » ou « talent acquisition », et repère quelqu'un qui recrute pour cette équipe ou ce site.",
            "**Regarde les e-mails déjà reçus.** L'e-mail « merci pour votre candidature » vient parfois d'une personne nommée ou d'une adresse de réponse.",
            "**Fais court.** Dis quel poste, donne la référence de l'offre, ajoute une ligne sur ce qui fait que tu corresponds, et demande s'il y a du nouveau. Un message, pas une série.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Chaque employeur a son propre site Workday : tiens une seule liste",
      blocks: [
        {
          type: "p",
          text: `Chaque employeur a son propre site carrières Workday, et tu te connectes en général à chacun séparément. Aucune page Workday ne liste toutes les offres auxquelles tu as postulé dans différentes entreprises. Workday a annoncé un [profil candidat](${WORKDAY_CANDIDATE_PROFILE}) réutilisable (en anglais), attendu début 2027, mais même alors tu postuleras toujours sur le site de chaque employeur.`,
        },
        {
          type: "p",
          text: `Tiens donc ta propre liste : entreprise, poste, référence de l'offre, date de candidature et date de relance. Notre [modèle gratuit de suivi dans Google Sheets](${blogPath("job-application-tracker-google-sheets")}) a ces colonnes toutes prêtes, et le [guide Workday](${atsPath("workday")}) reprend ce que dit la documentation de Workday sur la lecture de ton CV.`,
        },
        {
          type: "p",
          text: `Ou laisse Otto s'en charger. Le [suivi des candidatures](${SEO_PATHS.applicationTracker}) suit ${TRACKER_LIMITS.free} candidature avec un rappel de relance sur un compte gratuit. Avec ${PLANS.pro.name}, il en suit jusqu'à ${TRACKER_LIMITS.pro.toLocaleString("fr")} et déplace chaque carte quand tes e-mails de recrutement arrivent. ${PLANS.pro.name} active aussi Remplir avec Otto dans Otto pour Chrome, qui remplit les formulaires Workday et Greenhouse à partir de ton CV ; c'est toi qui vérifies et envoies ([voir les offres](/pricing)).`,
        },
      ],
    },
    {
      id: "fast-rejections",
      title: "Refusé en quelques minutes ?",
      blocks: [
        {
          type: "p",
          text: `Un « Not Selected » qui arrive juste après ta candidature vient en général d'une règle sur tes réponses au formulaire, pas d'une personne qui a lu ton CV. [La documentation Workday](${WORKDAY_KNOCKOUT}) (en anglais) indique que les employeurs peuvent créer des règles qui refusent automatiquement des candidats, par exemple ceux qui n'ont pas le droit de travailler dans le pays du poste. Lis [pourquoi les refus instantanés arrivent](${blogPath("instant-rejection-knockout-questions")}) avant ta prochaine candidature.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Si Workday a rempli ton formulaire avec les mauvais postes ou les mauvaises dates, teste ton fichier dans le vérificateur de CV gratuit. Il montre le texte que le logiciel de recrutement (ATS) tire de ton CV, pour voir ce qui a coincé.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Que veut dire « In Process » sur Workday ?",
      answer:
        "Que ta candidature est dans une étape active du processus de l'employeur. Selon la configuration de Workday, ça peut être le premier tri ou n'importe quelle étape jusqu'à l'offre : ce n'est ni un oui ni un non.",
    },
    {
      question: "Puis-je voir si quelqu'un a ouvert ma candidature Workday ?",
      answer:
        "Non. Candidate Home affiche un statut, pas qui a consulté ta candidature ni quand. Un changement de statut est le seul signe que tu reçois, et certains employeurs ne le changent qu'à la fin.",
    },
    {
      question: "Un changement de statut veut-il dire que je suis refusé ?",
      answer:
        "Pas à lui seul. Passer de Submitted à In Process veut en général dire que tu avances. Ce sont les intitulés comme Not Selected, No Longer Under Consideration ou Completed qui signifient que le poste est fermé pour toi.",
    },
    {
      question: "Combien de temps une candidature Workday reste-t-elle In Process ?",
      answer:
        "Il n'y a pas de durée fixe. Ça dépend du nombre de candidats et du rythme de l'équipe. Si deux semaines passent sans nouvelles, relance une fois, et continue de postuler ailleurs en attendant.",
    },
    {
      question: "Pourquoi ma candidature est-elle passée dans l'onglet Inactive ?",
      answer:
        "Chez les employeurs qui utilisent l'affichage standard de Workday, un poste passe en Inactive quand ta candidature se termine : tu as été refusé, tu t'es retiré ou le poste a été annulé.",
    },
    {
      question: "Workday m'envoie-t-il un e-mail quand mon statut change ?",
      answer:
        "Pas toujours. Le guide d'au moins un employeur explique à son personnel qu'un changement de statut n'envoie rien au candidat sauf si un message est rédigé : jette un œil au portail de temps en temps.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "workday-resume-autofill-not-working",
    "job-application-tracker-google-sheets",
  ],
};

export default article;
