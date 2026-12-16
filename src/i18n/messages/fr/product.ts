import type { Messages } from "..";
import type { Translation } from "../../types";

// Product and tool pages (resume builder, tracker), in French.
export default {
  common: {
    breadcrumb: "Fil d'Ariane",
    home: "Accueil",
    howItWorks: "Comment ça marche",
    questions: "Questions fréquentes",
    keepReading: "À lire aussi",
    seePlan: "Voir ce qu'inclut {pro}",
    trialFor: "{headline} pour {price}.",
    checkButtons: { match: "Comparer mon CV à une offre", check: "Vérifier mon CV" },
  },
  related: {
    examples: {
      title: "Exemples de CV",
      text: "{count} exemples complets par métier, chacun avec des lignes plus percutantes, les compétences et les erreurs courantes.",
    },
    templates: {
      title: "Modèles de CV",
      text: "{count} formats, chacun sur une seule colonne de vrai texte. {free} sont gratuits.",
    },
    jobMatch: {
      title: "Test de compatibilité",
      text: "Colle ton CV et une offre d'emploi pour voir lesquelles de ses compétences tu montres. Gratuit, sans connexion.",
    },
    ats: {
      title: "Guides ATS",
      text: "Des notes sourcées sur {count} logiciels de recrutement : comment ils lisent les fichiers, filtrent les candidats et les classent avec l'IA.",
    },
    compare: {
      title: "Comparer Otto Sensei",
      text: "Ce qui distingue Otto de {names}, d'après les propres pages de chaque produit.",
    },
    tracker: {
      title: "Suivi des candidatures",
      text: "Tes candidatures sur un seul tableau, avec le CV envoyé, des rappels de relance et les dates d'entretien.",
    },
  },
  builder: {
    meta: {
      title: "Créateur de CV gratuit avec IA et vérifications ATS",
      description:
        "Crée ton CV gratuitement : pars de zéro ou d'un fichier, vois le texte que lit le logiciel de recrutement, corrige les lignes faibles avec l'aide de l'IA d'Otto et télécharge un PDF propre.",
    },
    crumb: "Créateur de CV",
    eyebrow: "Créateur de CV gratuit",
    title: "Un créateur de CV",
    titleEm: "qui montre ce que lit le logiciel.",
    intro:
      "Pars d'un fichier, d'une page blanche ou d'un exemple. Otto vérifie chaque ligne, montre le texte que le logiciel de recrutement extrait de ton fichier, et le PDF se télécharge gratuitement.",
    action: "Créer mon CV",
    seeExamples: "Voir des exemples de CV",
    stepsTitle: "Comment Otto crée et vérifie un CV",
    stepsIntro:
      "Cinq étapes dans le studio. Arrête-toi après n'importe laquelle ; ton CV est enregistré dans ton navigateur au fur et à mesure.",
    steps: {
      start: {
        title: "Pars de ce que tu as",
        text: "Importe un fichier PDF ou Word, ton export de données LinkedIn ou un fichier JSON Resume, pars d'une page blanche, ou ouvre l'un des <link>exemples de CV</link>. Avec {pro}, Créer avec Otto rédige un premier jet à partir de quelques réponses sur tes postes.",
      },
      read: {
        title: "Vois ce que lit le logiciel de recrutement",
        text: "La vue recruteur montre le texte qu'un logiciel de recrutement extrait de ton fichier, dans l'ordre, avec des vérifications claires des coordonnées, des titres, des colonnes, des tableaux, des icônes, des dates et de la longueur. Chaque problème est accompagné de sa raison.",
      },
      fix: {
        title: "Corrige les lignes faibles avec Otto",
        text: "La vérification des lignes d'Otto signale celles qui ressemblent à une liste de tâches, qui oublient le résultat ou qui s'appuient sur des formules toutes faites. Demande-lui d'en corriger une : il te demande d'abord l'info qui manque, puis écrit la ligne à partir de ta réponse. Tu gardes, modifies ou ignores chaque suggestion. {free} inclut {fixes} corrections de ligne par mois.",
      },
      match: {
        title: "Compare-le à une offre",
        text: "Colle une offre d'emploi ou son lien pour voir quelles compétences elle cite, lesquelles ton CV montre et lesquelles manquent. Le <link>test de compatibilité</link> fonctionne sans connexion. Connecte-toi et Otto adapte une copie de ton CV à l'offre.",
      },
      download: {
        title: "Télécharge un PDF propre",
        text: "Choisis un format et le papier Lettre US ou A4, puis télécharge. Chaque format tient sur une seule colonne de vrai texte, testée en relisant le PDF. {freeFormats} sont gratuits, sans limite de téléchargement ; les {proFormats} autres formats et les téléchargements Word sont inclus avec {pro}.",
      },
    },
    plans: {
      title: "Ce qui est gratuit, et ce qu'ajoute {pro}",
      intro:
        "Prix en dollars américains. Des taxes peuvent s'appliquer. {max} coûte {price} par mois pour encore plus d'aide d'Otto chaque mois.",
      freeCta: "Créer mon CV",
      freeNote: "Sans carte bancaire",
      paidCta: "Voir {pro} et {max}",
      cancelAnytime: "Annule quand tu veux",
    },
    audiencesTitle: "À qui ça s'adresse",
    audiences: {
      newGrads: {
        title: "Jeunes diplômés et étudiants",
        text: "Mets la formation en premier, présente tes projets comme des expériences et tiens-toi à une page. L'<link>exemple jeune diplômé</link> montre la structure pour un B.Tech ou tout autre diplôme, et la vérification comme les PDF ne coûtent rien.",
      },
      changing: {
        title: "Changer de poste",
        text: "Importe le CV que tu as. La vue recruteur montre ce qu'il faut corriger en premier, et le test de compatibilité montre quelles compétences demandées par le prochain poste ton CV ne montre pas encore.",
      },
      abroad: {
        title: "Postuler à l'étranger",
        text: "Choisis le papier Lettre US pour les États-Unis et le Canada, et A4 pour la plupart des autres pays. N'ajoute ni photo, ni date de naissance, ni situation familiale, et indique les montants dans la devise de l'employeur.",
      },
      many: {
        title: "Postuler à beaucoup d'offres",
        text: "{pro} garde une copie adaptée pour chaque offre, rédige des lettres de motivation et des réponses aux questions de candidature, et suit jusqu'à {tracked} candidatures avec des rappels de relance.",
      },
    },
    indiaTitle: "CV pour des postes en Inde",
    indiaIntro:
      "Le CTC, le préavis, Naukri et les habitudes « biodata » des vieux modèles : où va chaque élément, et ce qu'il faut laisser de côté.",
    india: {
      ctc: {
        title: "Laisse le CTC hors du CV",
        text: "Les recruteurs demandent ton CTC actuel et attendu dans le formulaire de candidature, sur ton profil Naukri ou lors du premier appel. Laisse-le hors de la page, pour qu'un seul CV serve à toutes tes candidatures. Avec {pro}, quand Otto rédige une réponse à une question sur le salaire, il laisse un blanc à compléter.",
      },
      notice: {
        title: "Indique ton préavis là où on te le demande",
        text: "Mets-le dans le formulaire de candidature ou ton message d'accompagnement, pas sous ton nom. Otto ne le devine jamais : avec {pro}, une réponse rédigée qui a besoin de ton préavis contient un blanc entre crochets à compléter.",
      },
      naukri: {
        title: "Raconte la même histoire sur Naukri",
        text: "Importe sur ton profil Naukri le PDF que tu télécharges ici, et utilise sur le profil le même intitulé de poste et les mêmes compétences clés que sur le CV. Un recruteur qui te trouve là-bas voit ainsi deux fois la même histoire.",
      },
      biodata: {
        title: "Oublie les vieux détails « biodata »",
        text: "Photo, date de naissance, situation familiale, nom du père et déclaration signée viennent des vieux modèles. La plupart des employeurs ne les demandent pas, et les formats d'Otto n'ont pas de place pour une photo.",
      },
      marks: {
        title: "Montre tes notes tant qu'elles comptent",
        text: "Pour les jeunes diplômés, le CGPA et les notes de Class XII comptent encore, car beaucoup d'offres de recrutement sur campus et de postes de trainee fixent une note minimale. Après quelques années d'expérience, le diplôme et l'établissement suffisent.",
      },
    },
    examplesTitle: "Pars d'un exemple",
    examplesIntro:
      "Chacun est un CV complet que tu peux ouvrir dans le studio et personnaliser. <link>Voir les {count} exemples</link>.",
    faq: {
      free: {
        question: "Ce créateur de CV est-il vraiment gratuit ?",
        answer:
          "Oui. Créer, vérifier et télécharger un CV en PDF est gratuit, aux formats {freeFormats}, sans limite de téléchargement et sans carte bancaire. {free} inclut aussi {fixes} corrections de ligne et {tailors} versions adaptées d'Otto par mois. {pro} coûte {price} par mois pour plus d'adaptations, les lettres de motivation, tous les formats et les téléchargements Word.",
      },
      ai: {
        question: "Est-ce un créateur de CV avec IA ?",
        answer:
          "Oui, avec des limites voulues. L'IA d'Otto corrige des lignes, adapte des CV et rédige des lettres de motivation, mais uniquement à partir des faits que tu lui donnes : il demande des chiffres au lieu de les inventer, et tu valides chaque modification. La vue recruteur et la vérification des lignes reposent sur des règles simples, pas sur l'IA.",
      },
      ats: {
        question: "Mon CV passera-t-il l'ATS ?",
        answer:
          "Personne ne peut le promettre, car chaque employeur configure son logiciel de recrutement à sa manière. Otto te montre le texte qu'un logiciel extrait de ton fichier et signale ce qui pose souvent problème, comme les colonnes, les tableaux, les icônes et les zones de texte. Les <link>guides ATS</link> montrent ce que l'on sait du fonctionnement des logiciels courants.",
      },
      newGrads: {
        question: "Est-ce adapté aux jeunes diplômés ?",
        answer:
          "Oui. Pars de l'exemple jeune diplômé ou d'une page blanche, mets la formation en premier et tiens-toi à une page. {freeFormats} sont tous deux gratuits et conviennent à un premier CV.",
      },
      ctc: {
        question: "Dois-je mettre mon CTC et mon préavis sur mon CV ?",
        answer:
          "Non. Donne-les quand un formulaire de candidature, un recruteur ou ton profil Naukri te les demande. Un CV sans eux fonctionne pour toutes les candidatures, et ces chiffres changent plus souvent que ton travail.",
      },
      signUp: {
        question: "Dois-je m'inscrire ?",
        answer:
          "Pas pour créer, vérifier ou télécharger : ton CV est enregistré dans ton navigateur. Un compte gratuit le sauvegarde et active les {fixes} corrections de ligne d'Otto par mois. Connecte-toi avec Google ou un code reçu par e-mail, sans mot de passe.",
      },
      paper: {
        question: "Lettre US ou A4 ?",
        answer:
          "Les deux sont disponibles. Choisis Lettre US pour les postes aux États-Unis et au Canada, et A4 pour l'Inde, le Royaume-Uni, l'Europe et la plupart des autres pays. Ton texte reste le même dans les deux cas.",
      },
      word: {
        question: "Puis-je télécharger mon CV au format Word ?",
        answer:
          "Les téléchargements Word (.docx) sont inclus avec {pro}. Avec {free}, les téléchargements sont en PDF, autant que tu veux. <link>Voir les tarifs</link>.",
      },
    },
    closing: {
      otto: "Otto la loutre, en train de lire un CV",
      title: "Crée-le, vérifie-le, télécharge-le.",
      cta: "Créer mon CV",
      note: "Gratuit, et sans compte.",
    },
  },
  tracker: {
    meta: {
      title: "Suivi des candidatures avec mises à jour par e-mail",
      description:
        "Suis chaque candidature sur un seul tableau, avec le CV envoyé, des rappels de relance et les dates d'entretien. Avec {pro}, il se met à jour à partir de tes e-mails de candidature.",
    },
    crumb: "Suivi des candidatures",
    eyebrow: "Suivi des candidatures",
    title: "Un suivi de candidatures",
    titleEm: "qui suit le rythme de ta boîte mail.",
    action: "Suivre mes candidatures",
    planNote:
      "{free} suit jusqu'à {freeApplications}, {pro} ajoute les mises à jour depuis tes e-mails de candidature, et {max} en suit jusqu'à {maxApplications}.",
    applications: { one: "{count} candidature", other: "{count} candidatures" },
    check: {
      title: "Envoie un CV qui se lit bien",
      text: "Avant d'enregistrer ta prochaine candidature, vois lesquelles des compétences de l'offre ton CV montre et ce que le logiciel de recrutement lit dans ton fichier. Les deux vérifications sont gratuites.",
    },
    closing: {
      title: "Chaque candidature, sur un seul tableau.",
      art: "Otto la loutre, en train de lire une candidature",
    },
    intro:
      "Enregistre chaque offre à laquelle tu postules sur un seul tableau, avec le CV envoyé, un rappel de relance et la date d'entretien. Avec {pro}, tes e-mails de candidature déplacent chaque carte pour toi.",
    featuresTitle: "Ce que le suivi garde pour toi",
    features: {
      board: {
        title: "Un seul tableau, de À postuler à Offre",
        text: "Les offres que tu enregistres attendent dans À postuler. Fais glisser chaque carte vers Postulé, Entretien et Offre au fil des réponses, puis vers Clôturé quand c'est terminé.",
      },
      resume: {
        title: "Le CV que tu as envoyé",
        text: "Chaque candidature garde le CV ou la copie adaptée que tu as envoyé, pour que tu saches ce qu'ils ont lu. Après quelques envois, vois quelle version te décroche des entretiens.",
      },
      reminders: {
        title: "Des rappels de relance",
        text: "Otto te rappelle de relancer {followUp} jours après ta candidature, ou après le nombre de jours que tu choisis. Reporte un rappel de {snooze} jours ou efface-le. Après un entretien, il en programme un {afterInterview} jours ouvrés plus tard.",
      },
      interviews: {
        title: "Les dates d'entretien",
        text: "Ajoute le jour et l'heure de l'entretien, et Otto te le rappelle dans la cloche le matin même.",
      },
      emails: {
        title: "Mises à jour depuis tes e-mails de candidature ({pro})",
        text: "Obtiens ta propre adresse Otto et ajoute un filtre Gmail qui y transfère tes e-mails de candidature. Un e-mail « Merci pour votre candidature » ajoute l'offre à Postulé, et une invitation à un entretien la passe en Entretien avec la date.",
      },
      rules: {
        title: "Des règles fixes, un minimum de données",
        text: "Otto lit chaque e-mail transféré avec des règles fixes, pas avec l'IA. Il garde le domaine de l'expéditeur, l'objet et ce qu'il a trouvé, et supprime le reste. Les e-mails qu'il ne peut pas vérifier attendent que tu les vérifies.",
      },
    },
    steps: {
      add: {
        title: "Ajoute une candidature",
        text: "Saisis l'entreprise, l'intitulé du poste et le lien, ou indique que tu as postulé à une offre enregistrée. Choisis le CV que tu as envoyé.",
      },
      move: {
        title: "Fais-la avancer",
        text: "Fais glisser la carte au fil des réponses, et ajoute la date d'entretien et tes notes. Avec {pro}, tes e-mails de candidature le font pour toi.",
      },
      followUp: {
        title: "Relance au bon moment",
        text: "Quand un rappel arrive à échéance, relance, reporte-le ou marque l'offre comme sans réponse. Avec {pro}, Otto rédige le message de relance à partir de ton CV et de l'offre.",
      },
    },
    faq: {
      free: {
        question: "Le suivi des candidatures est-il gratuit ?",
        answer:
          "Oui. {free} suit jusqu'à {freeApplications} avec des rappels de relance. {pro} ajoute les mises à jour depuis tes e-mails de candidature, et {max} jusqu'à {maxApplications}. {pro} coûte {price} par mois.",
      },
      email: {
        question: "Comment se met-il à jour depuis mes e-mails ?",
        answer:
          "Avec {pro}, tu choisis un identifiant pour ta propre adresse Otto, tu l'ajoutes dans les paramètres de transfert de Gmail, tu confirmes qu'il s'agit bien de ton Gmail, puis tu ajoutes un filtre pour tes e-mails de candidature. Ça prend quelques minutes et ça se termine par un e-mail de test. Ensuite, chaque e-mail de candidature déplace sa carte, ou attend que tu le vérifies.",
      },
      privacy: {
        question: "Otto lit-il tous mes e-mails ?",
        answer:
          "Non. Seuls les e-mails que ton filtre Gmail transfère arrivent à Otto. Il lit chacun d'eux avec des règles fixes, pas avec l'IA, garde le domaine de l'expéditeur, l'objet et ce qu'il y a trouvé, comme l'entreprise, l'intitulé du poste et la date d'entretien, et supprime le reste. Ces données sont effacées au bout de six mois. La <link>politique de confidentialité</link> donne tous les détails.",
      },
      wrong: {
        question: "Et si Otto lit mal un e-mail ?",
        answer:
          "Annule n'importe quelle modification depuis la liste des e-mails lus par Otto. Quand il ne peut pas vérifier qui a envoyé un e-mail, rien ne bouge tant que tu ne l'as pas vérifié.",
      },
      versions: {
        question: "Puis-je voir quel CV décroche des entretiens ?",
        answer:
          "Oui. Chaque candidature garde le CV envoyé, donc le tableau compte les entretiens et les offres d'embauche obtenus par chaque version. Dès que deux versions ont chacune {minForRate} candidatures ou plus, Otto compare leurs taux d'entretien.",
      },
    },
  },
} satisfies Translation<Messages["product"]>;
