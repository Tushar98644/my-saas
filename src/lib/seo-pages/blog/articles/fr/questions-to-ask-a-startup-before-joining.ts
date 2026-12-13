import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { blogPath } from "../../../paths";

const YC_PICK_STARTUP =
  "https://www.ycombinator.com/blog/how-to-pick-the-right-startup-to-work-for";
const SEC_FORM_D =
  "https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/form-d";
const SEC_EDGAR = "https://www.sec.gov/edgar/search/";
const CARTA_OPTIONS = "https://carta.com/learn/equity/stock-options/";
const CARTA_EXERCISE_WINDOW =
  "https://carta.com/learn/equity/leaving-company/post-termination-exercise-period/";
const IRS_TOPIC_427 = "https://www.irs.gov/taxtopics/tc427";

const article: BlogArticle = {
  slug: "questions-to-ask-a-startup-before-joining",
  title: "Questions à poser à une start-up avant de la rejoindre",
  crumb: "Questions à poser",
  description:
    "Les questions à poser à une start-up avant d'accepter : runway, levées, équipe, ton rôle et tes BSPCE. Une checklist à copier et les signaux d'alerte.",
  topic: "Start-up",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Avant de rejoindre une start-up, demande combien de temps durera sa trésorerie, comment elle est financée, avec qui tu travailleras, ce que sera vraiment ton rôle et ce que valent exactement tes parts. Les bons fondateurs s'attendent à ces questions et y répondent clairement. Copie la checklist ci-dessous dans tes notes pour les derniers entretiens.",
  top: {
    kind: "checklist",
    title: "La checklist",
    intro:
      "Pas besoin de toutes les réponses dès le premier appel. Pose les questions sur l'argent et le rôle avant le dernier tour, et celles sur les parts une fois l'offre reçue.",
    items: [
      "Combien de mois de runway avez-vous au rythme de dépenses actuel ?",
      "Quand avez-vous levé des fonds pour la dernière fois, combien et auprès de qui ? Quand prévoyez-vous la prochaine levée ?",
      "Avez-vous du chiffre d'affaires ? Progresse-t-il, et avec combien de clients ?",
      "Pourquoi ce poste est-il ouvert maintenant, et que se passe-t-il si le recrutement ne fonctionne pas ?",
      "À qui vais-je rendre compte, et avec qui vais-je travailler au quotidien ?",
      "À quoi ressemblerait une réussite après mes 90 premiers jours, et après un an ?",
      "Combien de personnes sont parties l'an dernier, et pourquoi ?",
      "Combien de BSPCE ou de stock-options me proposez-vous, et combien d'actions existe-t-il au total ?",
      "Quel est le prix d'exercice, et comment a-t-il été fixé ?",
      "Quel est le calendrier d'acquisition (vesting) et la période de cliff, et combien de temps ai-je pour exercer après mon départ ?",
      "Que deviennent mes parts si l'entreprise est rachetée ?",
    ],
  },
  sections: [
    {
      id: "money",
      title: "L'argent : runway, levées et chiffre d'affaires",
      blocks: [
        {
          type: "p",
          text: `Le runway, c'est le nombre de mois avant qu'une start-up n'ait plus d'argent. Ryan Choi, de Y Combinator, conseille de demander le runway, le burn rate (ce que coûte l'entreprise chaque mois) et les projets de financement, et de choisir une start-up qui a assez de runway pour traverser une période difficile ([Y Combinator](${YC_PICK_STARTUP}), en anglais).`,
        },
        {
          type: "ul",
          items: [
            "**« Combien de mois de runway avez-vous ? »** Un chiffre clair est bon signe. « Tout va bien » n'est pas une réponse.",
            "**« Quand avez-vous levé pour la dernière fois, et quand lèverez-vous à nouveau ? »** Une entreprise qui vient de lever a plus de temps ; une autre sur le point de lever dépend de la réussite de ce tour.",
            "**« D'où vient le chiffre d'affaires ? »** Combien de clients, et si un seul client en représente l'essentiel.",
            "**« Que couperiez-vous si la prochaine levée prenait plus de temps ? »** Tu apprends comment les fondateurs pensent le risque.",
          ],
        },
        {
          type: "p",
          text: `Tu peux vérifier une partie toi-même. Aux États-Unis, beaucoup de start-up déposent un formulaire public, le Form D, auprès de la SEC après une levée privée ([SEC](${SEC_FORM_D}), en anglais), consultable dans [EDGAR](${SEC_EDGAR}). En France, les levées sont souvent annoncées dans la presse spécialisée, et les comptes déposés au greffe sont parfois publics.`,
        },
      ],
    },
    {
      id: "team",
      title: "L'équipe : les fondateurs et tes futurs collègues",
      blocks: [
        {
          type: "ul",
          items: [
            "**« Comment les fondateurs se sont-ils rencontrés, et comment répartissez-vous les décisions ? »**",
            "**« Pourquoi ce poste est-il ouvert ? »** Création de poste, remplacement, ou un vide que quelqu'un d'autre comblait jusqu'ici.",
            "**« Qui est parti l'an dernier, et pourquoi ? »** Un peu de rotation est normal ; une tendance, non.",
            "**« Puis-je parler à quelqu'un qui serait mon collègue direct ? »** Une bonne start-up dit oui.",
          ],
        },
        {
          type: "p",
          text: `Le conseil de Ryan Choi : juger les fondateurs à la qualité de leurs réponses, et chercher des réponses réfléchies et nuancées, qui abordent le pour et le contre ([Y Combinator](${YC_PICK_STARTUP}), en anglais).`,
        },
      ],
    },
    {
      id: "role",
      title: "Ton rôle : ce que tu feras vraiment",
      blocks: [
        {
          type: "ul",
          items: [
            "**« Sur quoi vais-je travailler le premier mois ? »** Une réponse précise montre qu'ils ont réfléchi au recrutement.",
            "**« À quoi ressemble la réussite à 90 jours et à un an ? »** C'est sur ça qu'on te jugera, alors fais-le formuler.",
            "**« De quoi serai-je responsable, et qu'est-ce que je partagerai ? »** Dans une petite structure, tu couvriras plusieurs métiers. Sache lesquels.",
            "**« Comment les priorités sont-elles fixées, et à quelle fréquence changent-elles ? »**",
            "**« À quoi ressemblent les horaires une semaine normale, et une semaine de lancement ? »**",
          ],
        },
      ],
    },
    {
      id: "equity",
      title: "Les parts : les conditions à obtenir par écrit",
      blocks: [
        {
          type: "note",
          text: "Ceci est une information générale, pas un conseil financier, juridique ou fiscal. Lis tes propres documents d'attribution et parle à un professionnel de la fiscalité avant d'exercer quoi que ce soit.",
        },
        {
          type: "p",
          text: "En France, les start-up attribuent souvent des BSPCE plutôt que des stock-options. Les questions ci-dessous restent les mêmes, mais la fiscalité n'est pas celle des exemples américains (409A, ISO, IRS), qui ne s'appliquent qu'aux États-Unis.",
        },
        {
          type: "table",
          caption: "Les questions sur les parts, et pourquoi chacune compte",
          head: ["Demande", "Pourquoi c'est important"],
          rows: [
            [
              "Combien d'options, et combien d'actions au total, sur une base entièrement diluée ?",
              "Le nombre d'options seul ne veut rien dire ; il te faut les deux chiffres pour savoir quelle part de l'entreprise tu détiendrais.",
            ],
            [
              "Quel est le prix d'exercice, et quand date la dernière évaluation (409A aux États-Unis) ?",
              "Le prix d'exercice est ce que tu paierais par action. Dans une société privée américaine, il est fixé au moins à la juste valeur de marché issue d'une évaluation 409A.",
            ],
            [
              "Quel est le calendrier d'acquisition et le cliff ?",
              "Un calendrier courant : quatre ans avec un cliff d'un an. Si tu pars avant ton premier anniversaire, tu n'as rien.",
            ],
            [
              "Combien de temps ai-je pour exercer après mon départ ?",
              "Selon Carta, ce délai est souvent de 90 jours, après quoi les options non exercées expirent. Certaines entreprises accordent plus.",
            ],
            [
              "S'agit-il d'ISO ou d'options non qualifiées ? (États-Unis)",
              "L'IRS, le fisc américain, taxe ces deux types différemment, y compris sur le moment où l'impôt est dû.",
            ],
            [
              "Que se passe-t-il si l'entreprise est rachetée ?",
              "Certaines attributions accélèrent l'acquisition en cas de vente (accélération) ; beaucoup, non.",
            ],
            [
              "Puis-je exercer par anticipation ?",
              "Certaines entreprises te laissent acheter des actions avant leur acquisition, ce qui peut changer leur imposition.",
            ],
          ],
        },
        {
          type: "p",
          text: `Sources, en anglais : [Carta sur les stock-options](${CARTA_OPTIONS}), [Carta sur le délai d'exercice](${CARTA_EXERCISE_WINDOW}), [IRS Topic 427](${IRS_TOPIC_427}).`,
        },
        {
          type: "p",
          text: "Demande aussi combien les investisseurs récupéreraient en premier en cas de vente. Ils détiennent en général des actions de préférence payées avant les actions ordinaires des salariés : un prix de vente qui paraît élevé peut donc laisser peu aux détenteurs d'actions ordinaires.",
        },
      ],
    },
    {
      id: "how-to-ask",
      title: "Comment et quand poser ces questions",
      blocks: [
        {
          type: "ol",
          items: [
            "**Premiers échanges :** parle du rôle et de l'équipe. Ça montre ton intérêt pour le travail.",
            "**Avant le dernier tour :** demande le runway, les levées et le chiffre d'affaires. C'est normal à ce stade.",
            "**Après l'offre :** pose toutes les questions sur les parts, et demande les réponses par écrit. C'est là que tu as le plus de poids.",
            "**Note tout.** Garde les réponses avec l'offre pour comparer deux offres équitablement.",
          ],
        },
        {
          type: "example",
          title: "Demander le runway sans paraître inquiet",
          context: "Exemple inventé, dit lors d'un dernier entretien",
          text: "Le poste m'enthousiasme, et je veux m'engager en connaissance de cause. Combien de mois de runway avez-vous au rythme de dépenses actuel, et quel est le plan pour la prochaine levée ?",
          why: "La question est liée à l'engagement, pas au doute, et demande un chiffre et un plan d'un coup.",
        },
      ],
    },
    {
      id: "red-flags",
      title: "Signaux d'alerte",
      blocks: [
        {
          type: "ul",
          items: [
            "Les fondateurs refusent de donner un chiffre de runway, même approximatif.",
            "On te donne ton nombre d'options mais pas le total des actions, ou on te dit que le prix d'exercice « n'a pas d'importance ».",
            "Pas d'offre écrite, ou une pression pour accepter dans la journée.",
            "Personne ne sait décrire ce que tu ferais le premier mois.",
            "Plusieurs personnes à ton poste sont parties l'an dernier.",
            "Les réponses changent selon la personne à qui tu demandes.",
          ],
        },
        {
          type: "p",
          text: "Un seul signal d'alerte n'est pas forcément rédhibitoire. Pose la question franchement ; la façon dont ils répondent en dit long.",
        },
      ],
    },
    {
      id: "next-steps",
      title: "Et ensuite",
      blocks: [
        {
          type: "p",
          text: `Tu hésites encore à rejoindre une start-up ? Lis [start-up ou grande entreprise](${blogPath("startup-vs-big-company")}). Tu cherches encore la bonne ? Vois [comment trouver un emploi en start-up](${blogPath("how-to-find-startup-jobs")}) et [comment entrer dans une start-up YC](${blogPath("how-to-get-a-job-at-a-yc-startup")}).`,
        },
        {
          type: "tool",
          tool: "scamCheck",
          text: "Une offre d'une start-up inconnue, uniquement par messagerie, qui demande tôt de l'argent ou tes coordonnées bancaires ? Colle le message dans le détecteur d'offres frauduleuses gratuit avant de répondre.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Est-ce impoli de demander son runway à une start-up ?",
      answer:
        "Non. Les investisseurs posent cette question aux fondateurs en permanence, et les bons s'y attendent aussi de la part des candidats. Pose-la avant le dernier tour, en expliquant que tu veux t'engager en connaissance de cause.",
    },
    {
      question: "Quelles questions poser sur les parts avant d'accepter ?",
      answer:
        "Le nombre d'options et le total des actions, le prix d'exercice et la date de la dernière évaluation, le calendrier d'acquisition et le cliff, le délai d'exercice après ton départ, le type d'options (BSPCE en France, ISO ou options non qualifiées aux États-Unis) et ce qui se passe en cas de rachat.",
    },
    {
      question: "Comment estimer ce que valent mes parts dans une start-up ?",
      answer:
        "Divise tes options par le total des actions sur une base entièrement diluée pour voir ta part, puis souviens-toi qu'elles ne valent quelque chose que si l'entreprise est vendue ou entre en Bourse à un bon prix. Vois-les comme un bonus possible, pas comme du salaire.",
    },
    {
      question: "Quel runway est rassurant pour une start-up que je rejoins ?",
      answer:
        "Il n'y a pas de chiffre unique. Le conseil de YC : chercher assez de runway pour traverser une période difficile et lever le tour suivant. Demande le chiffre, et le plan si la prochaine levée prend plus de temps.",
    },
    {
      question: "Faut-il poser ces questions dès le premier entretien ?",
      answer:
        "Parle du rôle et de l'équipe tôt. Garde le runway et les levées pour les tours suivants, et les parts pour après l'offre, quand tu as le plus de poids.",
    },
  ],
  tools: ["scamCheck", "jobMatch"],
  related: [
    "startup-vs-big-company",
    "how-to-get-a-job-at-a-yc-startup",
    "how-to-find-startup-jobs",
  ],
};

export default article;
