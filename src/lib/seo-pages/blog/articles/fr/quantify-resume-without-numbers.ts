import { PLANS } from "@/config/plans";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";

const article: BlogArticle = {
  slug: "quantify-resume-without-numbers",
  title: "Chiffrer son CV quand on n'a pas de chiffres",
  crumb: "Chiffrer son CV",
  description:
    "Pas de chiffre d'affaires ni de KPI ? Comment chiffrer les lignes de ton CV : quoi compter dans six métiers, estimations honnêtes, avant/après et un test.",
  topic: "CV",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Tous les conseils sur le CV disent « ajoute des chiffres ». Facile quand on travaille dans la vente. Si personne ne te donne de tableau de bord, les chiffres existent quand même : combien de personnes, à quelle fréquence, quelle taille, quelle vitesse. Voici où les trouver, et quoi écrire quand il n'y en a vraiment pas.",
  top: {
    kind: "checklist",
    title: "Cinq types de chiffres que tu as déjà",
    intro:
      "Passe ton dernier poste au crible de ces cinq questions. Note chaque réponse, même approximative, avant d'écrire la moindre ligne.",
    items: [
      "Combien : personnes servies, tickets clôturés, articles mis en rayon, élèves, patients, dossiers traités.",
      "À quelle fréquence : par service, par jour, par semaine, chaque trimestre.",
      "Quelle taille : budget, effectif de la classe, taille de l'équipe, surface du magasin, nombre de sites, taille d'un fichier ou d'une base.",
      "Quelle vitesse : délai de traitement, temps gagné, échéances tenues, rapidité avec laquelle on t'a confié plus.",
      "Classement ou sélection : meilleur vendeur d'une équipe de 12, choisi pour former les nouveaux, rappelé pour une deuxième saison.",
    ],
  },
  sections: [
    {
      id: "number-finder",
      title: "Où trouver des chiffres : six métiers",
      blocks: [
        {
          type: "p",
          text: "Trouve ton métier, ou le plus proche, et regarde ce qui se compte d'habitude. Les lignes d'exemple sont inventées, pour montrer la forme.",
        },
        {
          type: "table",
          caption: "Ce que tu peux compter, par métier",
          head: ["Métier", "Ce que tu peux compter", "Exemple de ligne (inventé)"],
          rows: [
            [
              "Commerce",
              "Clients par service, montants de caisse, articles réassortis, retours traités, taille de l'équipe",
              "Accueil d'environ 120 clients par service à la caisse la plus fréquentée du magasin",
            ],
            [
              "Soins infirmiers",
              "Patients par poste, lits du service, admissions, nouveaux infirmiers encadrés",
              "Prise en charge de 5 à 6 patients par poste dans un service de médecine-chirurgie de 32 lits",
            ],
            [
              "Enseignement",
              "Élèves, classes, niveaux, réunions avec les parents, projets menés",
              "Cours de SVT dans 4 classes de seconde, soit environ 110 élèves par an",
            ],
            [
              "Support client",
              "Tickets par jour, canaux, délai de réponse, articles d'aide rédigés",
              "Clôture d'environ 40 tickets par jour, par chat et par e-mail, sur 2 produits",
            ],
            [
              "Hôtellerie-restauration",
              "Couverts par soir, tables, événements, équipe formée",
              "Service de 60 à 80 couverts par soir dans un restaurant de 90 places",
            ],
            [
              "Développement logiciel",
              "Utilisateurs, requêtes, temps de build ou de chargement, incidents, services gérés",
              "Build nocturne ramené d'environ 40 à 15 minutes pour une équipe de 20 développeurs",
            ],
          ],
        },
      ],
    },
    {
      id: "ranges-and-estimates",
      title: "Fourchettes et estimations honnêtes : c'est permis",
      blocks: [
        {
          type: "p",
          text: "Pas besoin d'un rapport pour utiliser un chiffre. Il faut seulement pouvoir l'expliquer. « Environ 40 tickets par jour » est honnête si c'était une journée normale. Les fourchettes (« 5 à 6 patients »), les chiffres arrondis (« environ 300 abonnés ») et les minimums (« plus de 200 événements ») fonctionnent tous.",
        },
        {
          type: "p",
          text: "**Le test de l'entretien :** si on te demandait « d'où vient ce chiffre ? », pourrais-tu répondre en une phrase ? « J'avais en général cinq ou six patients, plus la nuit » passe le test. Un chiffre que tu ne sais pas expliquer n'a rien à faire sur ton CV.",
        },
      ],
    },
    {
      id: "before-and-after",
      title: "Avant, après : des lignes réécrites",
      blocks: [
        {
          type: "note",
          text: "Ces lignes sont inventées. Reprends la forme, puis mets tes propres chiffres, les vrais.",
        },
        {
          type: "example",
          title: "Commerce",
          context: "Vendeur ou vendeuse",
          text: "Avant : Chargé de conseiller les clients et de maintenir le magasin en ordre. Après : Conseil d'environ 120 clients par service et remise en place de 6 rayons chaque semaine avant les arrivages.",
          why: "« Chargé de » devient ce que tu as fait, avec combien et à quelle fréquence.",
        },
        {
          type: "example",
          title: "Assistant administratif",
          context: "Assistanat de direction",
          text: "Avant : Gestion des agendas de la direction. Après : Gestion des agendas de 3 directeurs, avec environ 25 réunions par semaine organisées sur 2 fuseaux horaires.",
          why: "La tâche est la même ; c'est l'échelle qui la rend concrète.",
        },
        {
          type: "example",
          title: "Enseignement",
          context: "Professeur en collège",
          text: "Avant : Animation d'un club après les cours. Après : Création d'un club de programmation après les cours, passé de 6 à 22 élèves la première année.",
          why: "Un chiffre avant et un chiffre après montrent une progression, sans résultats d'examen.",
        },
        {
          type: "example",
          title: "Support client",
          context: "Chargé de support",
          text: "Avant : Rédaction d'articles d'aide. Après : Rédaction de 12 articles d'aide sur la facturation, que l'équipe met désormais en lien dans ses réponses au lieu de tout réécrire.",
          why: "Combien, plus qui utilise ton travail : ça remplace le chiffre que tu n'as pas.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Quand il n'y a vraiment aucun chiffre",
      blocks: [
        {
          type: "p",
          text: "Certains travaux se comptent mal. Tu peux quand même rendre une ligne précise avec l'un de ces éléments :",
        },
        {
          type: "ul",
          items: [
            "**Le périmètre :** qui ou quoi était concerné. « pour les 4 agences régionales », « pour tout l'établissement ».",
            "**Qui l'utilise :** « une checklist remise désormais à chaque nouvel arrivant le premier jour ».",
            "**Avant ou après :** « remplacement d'une feuille d'inscription papier par un formulaire partagé, fin des salles réservées deux fois ».",
            "**Reconnaissance ou sélection :** « choisi pour former les nouveaux », « cité dans le rapport trimestriel des avis clients ».",
            "**Les premières fois :** « la première personne de l'équipe à… », « mise en place du premier point de retrait des commandes en ligne du magasin ».",
          ],
        },
      ],
    },
    {
      id: "words-that-hide",
      title: "Les mots qui cachent ce que tu as fait",
      blocks: [
        {
          type: "p",
          text: "Un chiffre manquant trahit souvent un verbe flou. Ces formules décrivent un poste, pas une action, donc il n'y a rien à compter :",
        },
        {
          type: "table",
          caption: "Débuts flous et quoi écrire à la place",
          head: ["Au lieu de", "Dis ce que tu as vraiment fait"],
          rows: [
            ["Chargé des plannings", "Planification de 14 employés à temps partiel sur 3 équipes"],
            [
              "Participation au lancement",
              "Rédaction des e-mails de lancement et réponses aux questions du premier jour",
            ],
            ["Accueil des clients", "Environ 50 appels par jour sur les commandes et les retours"],
            [
              "Travail sur le site web",
              "Refonte de la page contact et correction de 30 liens cassés",
            ],
            [
              "Impliqué dans le recrutement",
              "Entretiens avec 10 candidats et passage de leurs tests techniques",
            ],
          ],
        },
        {
          type: "p",
          text: `Si l'action reste difficile à cerner, liste ce que tu faisais un mardi ordinaire, heure par heure. Les réponses contiennent souvent des chiffres. Tu adaptes ton CV à une offre précise ? [Adapter son CV avec ChatGPT](${blogPath("tailor-resume-with-chatgpt")}) montre comment reprendre les mots de l'offre sans rien inventer.`,
        },
      ],
    },
    {
      id: "not-every-line",
      title: "Toutes les lignes n'ont pas besoin d'un chiffre",
      blocks: [
        {
          type: "p",
          text: "Un CV où chaque ligne finit par un chiffre se lit comme un tableur, et fait se demander lesquels sont gonflés. Mets des chiffres là où ils montrent une taille ou un résultat. Laisse les autres lignes présenter simplement une compétence, un outil ou une responsabilité. Quelques chiffres solides et vrais par poste valent mieux qu'un chiffre partout.",
        },
        {
          type: "p",
          text: `Pour voir ce que ça donne sur une page entière, parcours les [exemples de CV](${SEO_PATHS.resumeExamples}), comme ceux pour le [support client](${examplePath("customer-support")}) et l'[assistanat administratif](${examplePath("administrative-assistant")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Teste trois lignes maintenant",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Colle trois lignes de ton CV dans le vérificateur de lignes de CV gratuit. Il montre lesquelles commencent faiblement, oublient un résultat ou s'appuient sur des formules toutes faites.",
        },
        {
          type: "p",
          text: `Besoin d'aide pour réécrire les plus faibles ? Un compte Otto gratuit inclut ${PLANS.free.limits.fix} corrections de lignes par IA par mois dans le [créateur de CV](${SEO_PATHS.resumeBuilder}) ; ${PLANS.pro.name} en inclut ${PLANS.pro.limits.fix}. Compare chaque suggestion avec ce qui s'est vraiment passé avant de la garder.`,
        },
        {
          type: "p",
          text: `Vérifie ensuite le fichier entier avec le [vérificateur de CV](${SEO_PATHS.resumeChecker}) gratuit pour voir le texte qu'en tire le logiciel de recrutement (ATS).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Comment chiffrer mon CV si mon poste n'a pas de chiffres ?",
      answer:
        "Compte ce que tu as géré : personnes, tâches, articles ou demandes, et à quelle fréquence. Si rien ne se compte bien, décris le périmètre, qui utilise ton travail ou ce qui a changé grâce à toi.",
    },
    {
      question: "Puis-je donner des estimations sur mon CV ?",
      answer:
        "Oui, si l'estimation est honnête et que tu peux l'expliquer. Utilise « environ », une fourchette ou « plus de ». N'arrondis pas au-delà de ce qu'était vraiment une semaine normale.",
    },
    {
      question: "Et si mes chiffres sont confidentiels ?",
      answer:
        "Décris l'échelle sans le chiffre : « pour le plus gros client de l'entreprise », « un budget à sept chiffres » si c'est public, ou une évolution relative comme « délai d'attente réduit environ de moitié ».",
    },
    {
      question: "Combien de lignes de CV doivent contenir un chiffre ?",
      answer:
        "Il n'y a pas de nombre fixe. Vise quelques chiffres solides pour chaque poste récent, là où ils montrent une taille ou un résultat, et laisse les autres lignes décrire simplement tes compétences.",
    },
    {
      question: "« Chargé de », c'est mauvais sur un CV ?",
      answer:
        "C'est faible, car ça nomme une mission, pas ce que tu en as fait. Remplace-le par un verbe d'action et son résultat : « Planification de 14 employés » au lieu de « Chargé des plannings ».",
    },
  ],
  tools: ["bulletChecker", "resumeChecker", "aiResumeCheck"],
  related: [
    "tailor-resume-with-chatgpt",
    "entry-level-jobs-requiring-experience",
    "can-ats-read-pdf",
  ],
};

export default article;
