import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS } from "../../../paths";

const article: BlogArticle = {
  slug: "tell-me-about-yourself",
  title: "Répondre à « Présentez-vous » en entretien (modèle)",
  crumb: "Présentez-vous",
  description:
    "Réponds à « Présentez-vous » avec un modèle présent, passé, futur. Copie-le, puis vois des exemples : jeune diplômé, reconversion, profil confirmé.",
  topic: "Entretiens",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "C'est souvent la première question d'un entretien d'embauche, et la plus facile à rater en se perdant dans les détails. Une bonne réponse est courte : qui tu es aujourd'hui au travail, comment tu en es arrivé là, et pourquoi tu veux ce poste.",
  top: {
    kind: "template",
    title: "Le modèle présent, passé, futur",
    intro:
      "Remplis les crochets avec tes propres faits, puis dis-le à voix haute. Vise environ une minute.",
    parts: [
      {
        label: "Présent",
        hint: "Où tu en es aujourd'hui",
        text: "Je suis [ton poste ou ton domaine] chez [entreprise ou type d'équipe], où je [ta mission principale]. Récemment, j'ai [un résultat ou un projet, avec un vrai chiffre si tu en as un].",
      },
      {
        label: "Passé",
        hint: "Comment tu en es arrivé là",
        text: "Avant cela, j'ai [poste précédent, diplôme ou parcours], où j'ai [la compétence ou l'expérience dont ce poste a le plus besoin]. C'est là que j'ai appris [ce que ça t'a appris d'utile ici].",
      },
      {
        label: "Futur",
        hint: "Pourquoi ce poste",
        text: "Aujourd'hui, je cherche [le type de poste visé] parce que [ta vraie raison]. Votre offre m'a marqué parce que [un élément précis de l'offre ou de l'entreprise], et je pourrais vous apporter [le point fort qui y correspond].",
      },
    ],
  },
  sections: [
    {
      id: "what-they-want",
      title: "Ce que le recruteur veut entendre",
      blocks: [
        {
          type: "p",
          text: "La question paraît très ouverte, mais le recruteur ne te demande pas ta biographie. Il guette en général trois choses :",
        },
        {
          type: "ul",
          items: [
            "**Un résumé rapide de ton parcours**, pour savoir sur quelles expériences te relancer ensuite.",
            "**Ta façon de communiquer :** sais-tu te présenter clairement et brièvement, sans notes ?",
            "**Pourquoi tu es là :** ce que tu veux ensuite, et si ça colle avec ce poste.",
          ],
        },
        {
          type: "p",
          text: "La même question prend d'autres formes : « Parlez-moi de vous », « Présentez-moi votre parcours » ou « Pouvez-vous me parler de votre CV ? ». Le modèle fonctionne pour toutes.",
        },
      ],
    },
    {
      id: "how-to-fill-it-in",
      title: "Comment remplir le modèle",
      blocks: [
        {
          type: "ol",
          items: [
            `**Pars de l'offre.** Repère les deux ou trois éléments qu'elle demande le plus, et vérifie que ta réponse touche au moins l'un d'eux. L'outil gratuit de [compatibilité avec l'offre](${SEO_PATHS.jobMatch}) liste les compétences citées dans une offre et celles que ton CV montre.`,
            "**Choisis une preuve.** Un projet, un résultat ou un moment qui montre la compétence la plus recherchée. Donne un vrai chiffre si tu en as un. Sinon, décris l'échelle : qui utilisait ton travail, ou avec combien de personnes tu travaillais.",
            "**Écris-le, puis coupe.** Lis-le à voix haute avec un chronomètre. Si ça dépasse nettement la minute, raccourcis d'abord le passé : c'est en général le plus facile à couper.",
            "**Retiens les étapes, pas les mots.** Mémorise les trois parties et ta preuve, puis dis-le avec tes mots à chaque fois.",
            "**Termine sur ce poste.** Finis par la raison pour laquelle tu veux ce poste. Ça donne au recruteur une question suivante toute trouvée.",
          ],
        },
        {
          type: "table",
          caption: "Ce que contient chaque partie",
          head: ["Partie", "Quoi dire", "Longueur"],
          rows: [
            [
              "Présent",
              "Ton poste ou tes études actuels, et un résultat récent",
              "Deux ou trois phrases",
            ],
            [
              "Passé",
              "L'expérience qui t'a mené ici et qui colle au poste",
              "Deux ou trois phrases",
            ],
            ["Futur", "Ce que tu veux ensuite, et pourquoi ce poste", "Une ou deux phrases"],
          ],
        },
        {
          type: "p",
          text: "**Tu débutes ?** Ton présent peut être ton diplôme, un projet de fin d'études, un stage, une alternance ou un job étudiant. **Tu te reconvertis ?** Utilise le passé pour nommer les compétences transférables, et le futur pour expliquer le changement.",
        },
      ],
    },
    {
      id: "examples",
      title: "Exemples de réponses",
      blocks: [
        {
          type: "note",
          text: "Les personnes et les détails de ces exemples sont inventés. Reprends la structure et le ton, puis mets tes propres faits.",
        },
        {
          type: "example",
          title: "Jeune diplômé",
          context: "Candidature à un poste de data analyst junior",
          text: "Je viens de terminer un master en économie, et ce que j'ai préféré, c'est travailler sur des données. Pour mon mémoire, j'ai nettoyé trois ans de trajets du service de vélos en libre-service de ma ville avec SQL et Python, et construit un tableau de bord qui montrait quelles stations se vidaient en premier. Avant cela, j'ai fait un stage au service scolarité de mon université, où j'ai automatisé sous Excel un rapport hebdomadaire sur les inscriptions qui prenait presque une matinée à une collègue. C'est là que j'ai compris que j'aimais transformer des données brouillonnes en quelque chose que les gens utilisent vraiment. Aujourd'hui, je cherche un poste d'analyste junior pour faire ça à plein temps, et votre offre m'a marqué parce que votre équipe produit les rapports que vos équipes opérationnelles utilisent chaque jour.",
          why: "Elle commence par un vrai projet plutôt que par des adjectifs, cite les outils demandés dans l'offre et se termine sur ce que fait cette équipe.",
        },
        {
          type: "example",
          title: "Reconversion",
          context: "Une enseignante qui passe au customer success",
          text: "J'enseigne la physique-chimie en lycée depuis six ans, et ce que je fais le mieux, c'est aider les gens à prendre en main quelque chose de nouveau. L'an dernier, j'ai piloté le passage de mon équipe à une nouvelle plateforme pédagogique : j'ai formé 14 collègues, rédigé les guides pratiques et répondu à leurs questions pendant tout le premier semestre. Avant l'enseignement, j'ai travaillé dans le commerce, donc je connais aussi le côté client. Je me tourne vers le customer success parce qu'accompagner les gens et repérer où ils bloquent, c'est la partie de mon travail que j'ai le plus aimée. Votre poste m'a intéressée parce qu'il porte sur l'accompagnement des établissements scolaires, où mes deux expériences sont utiles.",
          why: "Elle annonce la reconversion tôt et l'appuie sur un exemple de la compétence dont le nouveau poste a le plus besoin. La phrase sur le commerce ajoute l'expérience client en une ligne.",
        },
        {
          type: "example",
          title: "Profil confirmé",
          context: "Un développeur backend senior",
          text: "Je suis développeur backend depuis huit ans, dernièrement dans une entreprise de paiement, où je dirige une équipe de quatre personnes responsable de notre API de paiement. Le projet dont je suis le plus fier, c'est le passage de nos nouvelles tentatives de paiement par une file d'attente : ça a mis fin aux doubles débits qu'on voyait pendant les pannes et rendu les astreintes bien plus calmes. Avant cela, j'ai passé trois ans en agence à construire des API pour des clients de secteurs très différents, ce qui m'a appris à comprendre vite un nouveau métier. Aujourd'hui, je cherche un poste senior où je pourrai porter un système de bout en bout et accompagner d'autres développeurs. Votre équipe m'intéresse parce que vous reconstruisez votre plateforme de facturation, un sujet proche de ce que je fais.",
          why: "Elle donne l'échelle en une ligne, la prouve avec un projet et son résultat, puis relie le passé à ce que cette équipe construit aujourd'hui.",
        },
      ],
    },
    {
      id: "mistakes",
      title: "Les erreurs à éviter",
      blocks: [
        {
          type: "ul",
          items: [
            "**Réciter ton CV.** Le recruteur l'a lu. Choisis ce qui compte pour ce poste et relie les éléments entre eux.",
            "**Commencer au tout début.** Commence par où tu en es aujourd'hui, et ne remonte que si c'est utile.",
            "**Être trop personnel.** Reste sur le travail. Une courte touche personnelle passe si elle est liée au poste, mais évite la famille, la santé, la religion et les autres sujets privés.",
            "**Rester vague.** « Je suis travailleur et j'ai l'esprit d'équipe » n'apprend pas grand-chose. Un exemple précis en dit plus qu'une liste d'adjectifs.",
            "**Parler trop longtemps.** Au-delà de deux minutes, conclus et laisse-le poser ses questions. Il reviendra sur ce qui l'intéresse.",
            "**Utiliser la même réponse partout.** Garde la structure, mais change la preuve et la partie « pourquoi ce poste » à chaque entretien.",
            "**Oublier pourquoi tu veux ce poste.** Sans la dernière partie, la réponse s'arrête net. Avec, le recruteur sait où aller ensuite.",
          ],
        },
      ],
    },
    {
      id: "adjust-it",
      title: "Adapte-la à ton interlocuteur",
      blocks: [
        {
          type: "ul",
          items: [
            "**Entretien téléphonique avec un recruteur :** fais plus court, et sois clair sur le type de poste que tu vises. Le recruteur vérifie souvent l'adéquation de base avant que tu rencontres l'équipe.",
            "**Manager du poste :** consacre une plus grande part de ta minute aux résultats et à ta façon de travailler avec les autres.",
            "**Entretien technique :** ajoute un peu plus de détails sur les outils et les systèmes que tu as utilisés, c'est là qu'on va creuser.",
            "**Jury ou entretien collectif :** adresse-toi à toute la salle, et reste aussi bref que face à une seule personne.",
            "**Une période sans emploi ou un licenciement :** si le sujet vient, dis-le en une phrase simple et passe à la suite. Par exemple : « Mon poste a été supprimé lors d'une réorganisation en mars, et depuis je termine une certification en gestion de projet. »",
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Entraîne-toi à voix haute",
      blocks: [
        {
          type: "p",
          text: "Dis ta réponse à voix haute plusieurs fois avant l'entretien, devant un proche ou avec le dictaphone de ton téléphone. Repère les mots de remplissage, la partie qui traîne, et vérifie que ta dernière phrase te relie clairement au poste.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Avant de t'entraîner, colle l'offre et ton CV dans l'outil gratuit de compatibilité avec l'offre. Il montre les compétences citées dans l'offre, pour que ta preuve en illustre une.",
        },
        {
          type: "p",
          text: `Tu envoies encore des candidatures ? Vérifie que ton CV raconte la même histoire que ta réponse : le recruteur l'aura souvent sous les yeux. Le [vérificateur de CV](${SEO_PATHS.resumeChecker}) gratuit montre le texte que le logiciel de recrutement (ATS) tire de ton fichier, pour vérifier qu'il se lit comme prévu.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Combien de temps doit durer ma réponse à « Présentez-vous » ?",
      answer:
        "Environ une minute est un bon objectif, et essaie de ne pas dépasser deux. C'est assez pour couvrir le présent, le passé et le futur avec un exemple, et assez court pour que le recruteur te questionne sur ce qui l'intéresse.",
    },
    {
      question: "Dois-je parler de ma vie personnelle ?",
      answer:
        "Surtout pas trop. Reste sur ton travail et ce poste. Un court détail personnel passe s'il est lié au poste, comme un loisir en rapport avec le produit, mais évite la famille, la santé, la religion et les autres sujets privés.",
    },
    {
      question: "« Présentez-moi votre parcours », c'est la même question ?",
      answer:
        "Presque. Garde la même structure présent, passé, futur, et suis un peu plus l'ordre de ton CV. Choisis quand même ce qui compte pour ce poste au lieu de reprendre chaque ligne.",
    },
    {
      question: "Et si j'ai peu d'expérience professionnelle ?",
      answer:
        "Commence par ce que tu as fait : diplôme, projets, stages, alternance, bénévolat ou job étudiant. Choisis-en un, et dis ce que tu as fait et ce que ça a donné. Puis dis ce que tu veux faire dans ce poste et pourquoi il t'attire.",
    },
    {
      question: "Comment expliquer une reconversion dans ma réponse ?",
      answer:
        "Annonce le changement en une phrase, puis relie ton ancien métier au nouveau poste avec une ou deux compétences transférables, appuyées par un exemple. Termine par la raison de ce changement maintenant et pourquoi ce poste te correspond.",
    },
    {
      question: "Dois-je apprendre ma réponse par cœur ?",
      answer:
        "Non. Retiens les trois parties et ton exemple principal, puis entraîne-toi à voix haute jusqu'à le dire naturellement. Un texte appris mot pour mot sonne souvent récité, et une phrase oubliée peut te déstabiliser.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [],
};

export default article;
