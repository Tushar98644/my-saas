import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";

const INC_XYZ =
  "https://www.inc.com/bill-murphy-jr/google-recruiters-say-these-5-resume-tips-including-x-y-z-formula-will-improve-your-odds-of-getting-hired-at-google.html";
const GOVEXEC_XYZ =
  "https://www.govexec.com/management/2016/03/google-just-revealed-incredibly-simple-formula-killer-resumes/126536/";

const article: BlogArticle = {
  slug: "xyz-resume-formula",
  title: "La formule XYZ pour le CV : 30 exemples par métier",
  crumb: "Formule XYZ",
  description:
    "La formule XYZ du CV, « j'ai accompli X, mesuré par Y, en faisant Z », avec un modèle à remplir et 30 exemples : commerce, soins, enseignement et plus.",
  topic: "CV",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "La formule XYZ transforme une mission en résultat : « J'ai accompli [X], mesuré par [Y], en faisant [Z]. » X est ce que tu as obtenu, Y le chiffre ou la preuve, et Z la façon dont tu l'as fait. Voici une version à remplir, une forme courte et 30 exemples dans six types de métiers.",
  top: {
    kind: "template",
    title: "Le modèle XYZ à remplir",
    intro:
      "Remplis les crochets pour une ligne de ton CV, puis lis-la à voix haute. Si elle dépasse deux lignes sur la page, utilise la forme courte plus bas.",
    parts: [
      {
        label: "X : le résultat",
        hint: "Ce qui a changé grâce à toi",
        text: "[nom ou verbe d'action] [ce que tu as amélioré, construit, réparé ou livré]",
      },
      {
        label: "Y : la mesure",
        hint: "Un chiffre, ou l'échelle si tu n'as pas de chiffre",
        text: "[combien, quelle quantité, quelle vitesse, ou pour qui : « pour 40 clients par jour », « de 5 jours à 2 »]",
      },
      {
        label: "Z : comment tu l'as fait",
        hint: "La compétence ou l'action qui compte pour le poste",
        text: "grâce à [ce que tu as fait précisément, en citant un outil ou une méthode de l'offre si ça colle]",
      },
    ],
  },
  sections: [
    {
      id: "where-it-came-from",
      title: "D'où vient la formule XYZ",
      blocks: [
        {
          type: "p",
          text: `On attribue la formule à Laszlo Bock, ancien DRH de Google, qui l'a partagée comme conseil pour écrire un meilleur CV ([Inc.](${INC_XYZ}), en anglais). Dans un entretien au New York Times, il la formulait ainsi : « J'ai accompli X, par rapport à Y, en faisant Z » ([Government Executive](${GOVEXEC_XYZ}), en anglais).`,
        },
        {
          type: "p",
          text: "Ce n'est pas une règle réservée à Google. Elle marche pour tous les métiers, parce qu'elle oblige à donner les trois choses qu'un lecteur cherche dans une ligne : ce que tu as fait, avec quel résultat, et comment.",
        },
      ],
    },
    {
      id: "how-to-write-one",
      title: "Comment écrire une ligne XYZ",
      blocks: [
        {
          type: "ol",
          items: [
            "**Pars d'une mission.** Prends une ligne simple de ton CV, comme « Gestion des réclamations clients ».",
            "**Demande-toi « et alors ? ».** Qu'est-ce qui s'est amélioré grâce à toi ? Moins de réclamations, des réponses plus rapides, un client plus satisfait. C'est X.",
            "**Trouve la mesure.** Un nombre, une durée, un montant, une note, ou l'échelle (combien de personnes, à quelle fréquence). C'est Y.",
            "**Nomme le comment.** L'action ou la compétence derrière, idéalement une que l'offre demande. C'est Z.",
            "**Change l'ordre si ça se lit mieux.** Les parties peuvent venir dans n'importe quel ordre. Beaucoup de lignes se lisent mieux avec le résultat d'abord : « Demandes de remboursement réduites d'un tiers grâce à la réécriture des e-mails de confirmation de commande. »",
          ],
        },
        {
          type: "note",
          text: "Tous les exemples ci-dessous sont inventés pour montrer la forme. Mets tes propres chiffres, les vrais ; n'en invente jamais.",
        },
      ],
    },
    {
      id: "retail-examples",
      title: "Exemples dans le commerce",
      blocks: [
        {
          type: "ul",
          items: [
            "Ventes additionnelles en caisse passées d'environ 15 à 25 par jour en proposant piles et étuis avec chaque achat d'électronique.",
            "Attente en caisse le week-end ramenée sous les 5 minutes en formant 4 employés de la réserve à tenir une deuxième caisse.",
            "Démarque inconnue au rayon cosmétique réduite d'environ 1 200 € par trimestre en plaçant les articles chers en vue du comptoir.",
            "Inventaire mensuel bouclé en 2 nuits au lieu de 3 en découpant le magasin en zones, avec un scanner par zone.",
            "Meilleure note du magasin à l'enquête de satisfaction 3 mois de suite en accueillant chaque client dans la minute suivant son arrivée au rayon.",
          ],
        },
      ],
    },
    {
      id: "nursing-examples",
      title: "Exemples dans les soins infirmiers",
      blocks: [
        {
          type: "ul",
          items: [
            "Temps de transmission au changement d'équipe ramené d'environ 40 à 25 minutes grâce à une fiche de transmission d'une page au lit du patient, dans un service de chirurgie de 30 lits.",
            "Chutes de patients dans le service passées de 6 à 2 par trimestre en organisant des tournées horaires et des vérifications des alarmes de lit pour les patients à risque.",
            "Encadrement de 12 infirmiers jeunes diplômés la première année du programme de tutorat, grâce à une grille de compétences sur 6 semaines conçue avec la cadre formatrice.",
            "Éducation de sortie faite à chaque patient avant son départ, au lieu de la plupart, en ajoutant une étape de reformulation à la checklist de sortie.",
            "3 erreurs médicamenteuses repérées avant administration en un an grâce à la double vérification des médicaments à haut risque au lit du patient.",
          ],
        },
      ],
    },
    {
      id: "teaching-examples",
      title: "Exemples dans l'enseignement",
      blocks: [
        {
          type: "ul",
          items: [
            "Élèves de 4e lisant au niveau attendu passés d'environ la moitié aux deux tiers en un an grâce à des groupes de lecture en petit effectif trois fois par semaine.",
            "Devoirs non rendus réduits d'environ un tiers dans deux classes de maths en publiant des checklists hebdomadaires et en écrivant aux parents chaque vendredi.",
            "Création d'une séquence de 10 cours sur le climat, désormais utilisée par les 4 professeurs de sciences de l'établissement.",
            "Club de robotique passé de 8 à 30 élèves grâce à l'inscription à un concours régional et au recrutement à la pause déjeuner.",
            "Passage des notes de toute l'équipe à un carnet de notes en ligne partagé en un trimestre, en formant 9 collègues en deux sessions après les cours.",
          ],
        },
      ],
    },
    {
      id: "customer-support-examples",
      title: "Exemples dans le support client",
      blocks: [
        {
          type: "ul",
          items: [
            "Délai de première réponse aux tickets par e-mail ramené de 9 heures à 2 grâce à des réponses types pour les 20 questions les plus fréquentes.",
            "Environ 150 tickets de facturation en moins par mois grâce à 12 articles d'aide sur les factures et les remboursements.",
            "Note de satisfaction client maintenue à 4,8/5 au fil de 2 000 chats grâce à une relance sous 24 heures de chaque conversation non résolue.",
            "8 comptes qui demandaient à résilier conservés en un trimestre en proposant un appel de configuration et en réglant leurs problèmes de prise en main.",
            "Formation des nouveaux conseillers ramenée de 4 semaines à 2 grâce à une bibliothèque de vidéos commentées sur de vrais tickets.",
          ],
        },
        {
          type: "p",
          text: `Pour un CV complet, vois l'[exemple de CV pour le support client](${examplePath("customer-support")}).`,
        },
      ],
    },
    {
      id: "hospitality-examples",
      title: "Exemples dans l'hôtellerie-restauration",
      blocks: [
        {
          type: "ul",
          items: [
            "Note des avis en ligne de l'hôtel passée de 4,1 à 4,5 en un an en répondant à chaque avis et en réglant avec l'équipe d'étage les 3 plaintes les plus fréquentes.",
            "Temps d'envoi des plats le vendredi soir ramené de 22 à 15 minutes en réorganisant la cuisine en postes de préparation et de finition.",
            "Gaspillage alimentaire réduit d'environ 300 € par semaine en passant à des niveaux de stock quotidiens et à un étiquetage premier entré, premier sorti.",
            "14 événements privés réservés en une saison grâce à un menu événementiel simple et à une réponse le jour même à chaque demande.",
            "Formation de 10 nouveaux serveurs en un été grâce à un guide de 2 pages sur la carte et les vins, et à un binôme avec un serveur expérimenté.",
          ],
        },
      ],
    },
    {
      id: "software-and-data-examples",
      title: "Exemples dans le développement et la data",
      blocks: [
        {
          type: "ul",
          items: [
            "Temps de chargement de la page de paiement ramené de 3,2 à 1,4 seconde grâce au chargement différé des images et à la suppression de deux scripts inutilisés.",
            "Fin des doubles débits pendant les pannes de paiement grâce au passage des nouvelles tentatives par une file d'attente avec clés d'idempotence.",
            "Environ 6 heures par semaine gagnées pour l'équipe analytics en remplaçant un rapport Excel manuel par un tableau de bord SQL et Looker programmé.",
            "Échecs des chargements de données nocturnes passés de plusieurs par mois à zéro en un trimestre grâce à des contrôles du nombre de lignes et des alertes dans le pipeline.",
            "Mode hors ligne de l'application mobile livré avec 2 semaines d'avance en découpant le travail en 5 petites mises en production derrière des feature flags.",
          ],
        },
        {
          type: "p",
          text: `Vois des exemples complets pour un [développeur](${examplePath("software-engineer")}) et un [data analyst](${examplePath("data-analyst")}).`,
        },
      ],
    },
    {
      id: "short-form",
      title: "Quand la ligne XYZ est trop longue : la forme courte",
      blocks: [
        {
          type: "p",
          text: "Une ligne XYZ complète peut faire trois lignes sur la page. Dans ce cas, garde le résultat et la mesure, et réduis le comment à quelques mots :",
        },
        {
          type: "example",
          title: "Complète et courte",
          context: "La même ligne inventée, de deux façons",
          text: "Complète : Délai de première réponse aux tickets par e-mail ramené de 9 heures à 2 grâce à des réponses types pour les 20 questions les plus fréquentes et à l'envoi des tickets de facturation dans une file à part. Courte : Délai de première réponse ramené de 9 heures à 2 grâce aux réponses types et au tri des tickets.",
          why: "La forme courte garde le chiffre et la méthode, ce que le lecteur cherche d'un coup d'œil, et laisse de côté le détail que tu peux expliquer en entretien.",
        },
      ],
    },
    {
      id: "xyz-vs-star-vs-car",
      title: "XYZ, STAR ou CAR",
      blocks: [
        {
          type: "table",
          caption: "Trois formules et quand utiliser chacune",
          head: ["Formule", "Parties", "Idéale pour"],
          rows: [
            ["XYZ", "Résultat, mesure, comment", "Les lignes du CV"],
            [
              "CAR",
              "Contexte (ou défi), action, résultat",
              "Les lignes du CV avec un problème à nommer",
            ],
            ["STAR", "Situation, tâche, action, résultat", "Les réponses orales en entretien"],
          ],
        },
        {
          type: "p",
          text: "Elles disent toutes la même chose : ce que tu as fait et ce que ça a donné. XYZ est la plus serrée, d'où son intérêt pour une ligne de CV. STAR laisse de la place au contexte, ce qui convient à une réponse en entretien.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Pas de chiffre à utiliser ?",
      blocks: [
        {
          type: "p",
          text: `Tous les postes n'ont pas de tableau de bord. Y peut être l'échelle plutôt qu'un résultat : combien de personnes, à quelle fréquence, quel budget, combien de sites. « Accompagnement de 30 enseignants » ou « dans un restaurant de 120 couverts » donnent une idée de la taille. Les estimations sont permises si tu les signales (« environ », « près de ») et que tu peux expliquer d'où elles viennent. Pour d'autres façons de trouver un chiffre, vois [comment chiffrer son CV sans chiffres](${blogPath("quantify-resume-without-numbers")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Teste tes lignes",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Colle tes lignes dans le vérificateur de lignes de CV gratuit. Il signale celles qui commencent faiblement, oublient un résultat ou s'appuient sur des formules toutes faites : tu sais lesquelles passer à la formule XYZ.",
        },
        {
          type: "p",
          text: `Avec un compte Otto gratuit, tu as aussi ${PLANS.free.limits.fix} corrections de lignes par IA par mois dans le [créateur de CV](${SEO_PATHS.resumeBuilder}). Pour comprendre pourquoi les lignes centrées sur les résultats comptent quand personne ne te répond, vois [pas d'entretien ? le diagnostic de ton CV en 10 minutes](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Qu'est-ce que la formule XYZ pour un CV ?",
      answer:
        "C'est un modèle de ligne de CV : « J'ai accompli [X], mesuré par [Y], en faisant [Z]. » X est le résultat, Y le chiffre ou la preuve, et Z l'action ou la compétence derrière.",
    },
    {
      question: "Qui a créé la formule XYZ ?",
      answer:
        "On l'attribue à Laszlo Bock, ancien DRH de Google, qui l'a partagée comme conseil pour le CV et l'a décrite dans un entretien au New York Times : « J'ai accompli X, par rapport à Y, en faisant Z. »",
    },
    {
      question: "Chaque ligne doit-elle suivre la formule XYZ ?",
      answer:
        "Non. Garde-la pour tes lignes les plus fortes, surtout les deux ou trois premières de chaque poste. Quelques lignes courtes sur le périmètre ou les outils autour, c'est très bien.",
    },
    {
      question: "La formule XYZ marche-t-elle pour un CV en anglais ?",
      answer:
        "Oui. Elle fonctionne de la même façon sur un CV français et sur un « resume » américain ; seuls la longueur et le nom des rubriques changent en général.",
    },
    {
      question: "Et si mes résultats étaient un travail d'équipe ?",
      answer:
        "Dis-le et précise ta part : « Contribution à la baisse du temps d'envoi des plats de 22 à 15 minutes en repensant les postes de préparation avec le chef. » S'attribuer seul le résultat d'une équipe se repère facilement en entretien.",
    },
  ],
  tools: ["bulletChecker", "aiResumeCheck", "jobMatch"],
  related: [
    "quantify-resume-without-numbers",
    "resume-for-ai-screening",
    "why-am-i-not-getting-interviews",
  ],
};

export default article;
