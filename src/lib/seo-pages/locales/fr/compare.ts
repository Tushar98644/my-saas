import type { CompareTranslation, CompareValues } from "../../compare";

// Comparisons of Otto Sensei with other resume tools, in French.
export default function compare(v: CompareValues): CompareTranslation {
  const OTTO = {
    what: {
      answer: "Toute ta recherche d'emploi",
      detail: `Vérifie et crée ton CV, puis trouve des offres ouvertes classées pour lui. Pro ajoute une copie adaptée, une lettre de motivation et des messages de prise de contact pour chaque offre, jusqu'à ${v.proApplications} candidatures mises à jour depuis tes e-mails, la préparation aux entretiens et un site portfolio.`,
    },
    score: {
      answer: "Chaque point expliqué",
      detail:
        "Le test de compatibilité gratuit note ton CV face à une offre sur 100 et montre chaque point : compétences, intitulé, années, diplôme, fichier et lieu.",
    },
    free: {
      answer: `${v.plural({ one: "{count} CV", other: "{count} CV" }, v.freeResumes)}, sans carte`,
      detail: `Vérifie-le, corrige-le et télécharge-le en PDF aux formats ${v.freeFormats}, avec ${v.fixes} corrections de ligne d'Otto par mois, tes ${v.freeJobMatches} offres les plus compatibles et ${v.plural({ one: "{count} candidature suivie", other: "{count} candidatures suivies" }, v.freeApplications)}.`,
    },
    paid: {
      answer: `Pro : ${v.proMonthly} par mois`,
      detail: `Ou ${v.proTwoWeeks} pour 2 semaines, ou ${v.proThreeMonths} pour 3 mois. Annule quand tu veux.`,
    },
    downloads: {
      answer: "PDF gratuits, sans limite",
      detail: `Aux formats ${v.freeFormats}. Tous les formats et les téléchargements Word (.docx) sont inclus avec Pro.`,
    },
    formats: {
      answer: `${v.templateCount} formats, ${v.freeTemplateCount} gratuits`,
      detail: `Chacun reprend une mise en page de CV très répandue : ${v.freeFormats} avec Free, tous avec Pro.`,
    },
    jobs: {
      answer: "Associées à ton CV",
      detail: `Des offres ouvertes issues des pages carrières des entreprises et de flux d'offres publics, lues chaque jour. Free affiche tes ${v.freeJobMatches} plus proches ; Pro les affiche toutes.`,
    },
    systems: {
      answer: `Repère ${v.systemCount} logiciels de recrutement`,
      detail:
        "À partir du lien d'une offre, avec des notes sourcées sur la façon dont chacun traite les candidatures.",
    },
    apply: {
      answer: "Tu cliques sur Envoyer",
      detail:
        "Otto pour Chrome montre ta compatibilité sur l'offre elle-même. Avec Pro, Fill with Otto remplit le formulaire à partir de ton CV ; tu le vérifies et tu l'envoies.",
    },
  };

  const SHOWN_SCORE = {
    title: "Un score qui montre chaque point",
    text: "Il n'existe pas de score ATS standard : chaque logiciel de recrutement classe les candidats à sa façon, et aucun ne te montre de chiffre. Le test de compatibilité gratuit d'Otto donne un score sur 100 et montre d'où vient chaque point : compétences, intitulé, années, diplôme, fichier et lieu.",
  };

  const FREE_PDFS = {
    title: "Les téléchargements PDF sont gratuits",
    text: "Vérifier, modifier et télécharger un CV en PDF ne coûte rien, sans limite de téléchargements.",
  };

  const EMPLOYER_JOBS = {
    title: "Des offres issues des sites des employeurs",
    text: "Otto lit chaque jour les pages carrières des entreprises et des flux d'offres publics, et classe les offres selon ton CV. Pro ouvre le lien vers chaque annonce d'origine.",
  };

  const SOURCED_NOTES = {
    title: "Des notes sourcées sur les logiciels de recrutement",
    text: `Chacune des notes d'Otto sur ${v.systemCount} logiciels de recrutement renvoie à la page d'où elle vient.`,
  };

  const READ_BACK = {
    title: "Des formats testés en les relisant",
    text: "Chaque format tient sur une seule colonne de vrai texte, et chaque PDF est testé en le relisant.",
  };

  return {
    jobscan: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Un scanner de CV",
            detail:
              "Il compare ton CV à une offre d'emploi et donne un taux de correspondance, avec en plus un créateur de CV, un suivi des candidatures, des offres compatibles, l'optimisation LinkedIn, un générateur de lettres de motivation, la candidature automatique et l'entraînement aux entretiens par IA.",
          },
        },
        {
          label: "Score",
          otto: OTTO.score,
          them: {
            answer: "Un taux de correspondance",
            detail:
              "Un par analyse, avec un objectif d'au moins 75 %. Il repose d'abord sur les compétences techniques, puis sur le niveau d'études (seulement quand l'offre demande un diplôme avancé), l'intitulé du poste, les compétences comportementales et d'autres mots-clés.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Analyses gratuites chaque mois",
            detail:
              "Des analyses de CV chaque mois (cinq, selon le blog de Jobscan), le créateur de CV et un essai Premium de 7 jours.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Premium, au mois ou au trimestre",
            detail: "Jobscan indique ses prix sur sa page des forfaits.",
          },
        },
        {
          label: "Offres d'emploi",
          otto: OTTO.jobs,
          them: {
            answer: "Offres compatibles et candidature automatique",
            detail:
              "Des offres associées à ton CV. Avec la candidature automatique, tu vérifies chaque candidature avant son envoi.",
          },
        },
        {
          label: "Logiciels de recrutement",
          otto: OTTO.systems,
          them: {
            answer: "Détecte les logiciels connus",
            detail:
              "Il indique le logiciel de recrutement (ATS) utilisé pour une offre quand il reconnaît le logiciel de l'entreprise.",
          },
        },
      ],
      differences: [SHOWN_SCORE],
      extras: [FREE_PDFS, EMPLOYER_JOBS, SOURCED_NOTES],
      sources: [
        { label: "Page d'accueil de Jobscan" },
        { label: "Tutoriel Jobscan" },
        { label: `Blog de Jobscan, « Jobscan vs Rezi » (${v.date("2026-06-18")})` },
        { label: `Blog de Jobscan, « Jobscan vs Huntr » (${v.date("2026-08-07")})` },
      ],
    },
    rezi: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Un créateur de CV par IA",
            detail:
              "Avec un agent IA pour le CV, un vérificateur de CV et un scanner de mots-clés, un générateur de lettres de motivation, l'entraînement aux entretiens par IA et la recherche d'emploi.",
          },
        },
        {
          label: "Score",
          otto: OTTO.score,
          them: {
            answer: "Le Rezi Score",
            detail:
              "Il évalue ton CV selon 23 indicateurs clés, section par section. Limité avec Free, complet avec Pro.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "1 CV, 3 PDF",
            detail:
              "Plus 1 entretien IA. Le Rezi Score et le ciblage des mots-clés par IA sont limités.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Pro : ${v.reziPro} par mois`,
            detail: `Avec CV, téléchargements PDF et entretiens IA illimités, et une relecture par un expert chaque mois. Lifetime : ${v.usd(149)} en une fois, avec les fonctions de Pro mais sans relecture mensuelle.`,
          },
        },
        {
          label: "Téléchargements",
          otto: OTTO.downloads,
          them: { answer: "3 PDF avec Free", detail: "Illimités avec Pro." },
        },
        {
          label: "Offres d'emploi",
          otto: OTTO.jobs,
          them: { answer: "Un outil de recherche d'emploi" },
        },
      ],
      differences: [
        SHOWN_SCORE,
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} Le forfait Free de Rezi inclut 3 téléchargements PDF.`,
        },
        {
          title: "Un prix mensuel plus bas",
          text: `Otto Pro coûte ${v.proMonthly} par mois ; Rezi Pro coûte ${v.reziPro} par mois.`,
        },
      ],
      extras: [EMPLOYER_JOBS],
      sources: [{ label: "Page des tarifs de Rezi" }, { label: "Page d'accueil de Rezi" }],
    },
    kickresume: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Créateur de CV et de lettres",
            detail:
              "Avec un rédacteur IA, un vérificateur de CV ATS, un créateur de site personnel, un site d'offres d'emploi, et des applis iOS et Android.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "4 modèles de CV basiques",
            detail:
              "Plus 4 modèles de lettre de motivation, 1 modèle de site basique et des téléchargements illimités. Le rédacteur IA et le vérificateur de CV ne sont pas inclus.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Premium, prix selon le pays",
            detail: `${v.usd(9)} pour un mois, ${v.usd(18)} pour trois ou ${v.usd(48)} pour un an. Il ajoute plus de 40 modèles, le rédacteur IA, le vérificateur de CV ATS, l'import LinkedIn et PDF, et les applis mobiles.`,
          },
        },
        {
          label: "Téléchargements",
          otto: OTTO.downloads,
          them: { answer: "Illimités avec tous les forfaits" },
        },
        {
          label: "Modèles",
          otto: OTTO.formats,
          them: {
            answer: "Plus de 40 avec Premium",
            detail: "4 avec Free. Premium ajoute plus de couleurs et de polices.",
          },
        },
      ],
      differences: [
        {
          title: "Une vérification de CV avec Free",
          text: "La vue recruteur gratuite d'Otto montre le texte que le logiciel de recrutement extrait de ton fichier, avec une raison simple pour chaque problème. Le vérificateur de CV ATS de Kickresume est inclus avec Premium.",
        },
        {
          title: "De l'aide IA avec Free",
          text: `Free inclut ${v.fixes} corrections de ligne par mois avec Otto. Le rédacteur IA de Kickresume est inclus avec Premium.`,
        },
      ],
      extras: [READ_BACK, EMPLOYER_JOBS],
      sources: [
        { label: "Page des tarifs de Kickresume" },
        { label: "Page d'accueil de Kickresume" },
      ],
    },
    "resume-io": {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Créateur de CV et de lettres",
            detail:
              "Avec un rédacteur IA, un outil de score ATS, un site d'offres d'emploi, la mise en relation avec des recruteurs, la candidature automatique par son équipe, l'entraînement aux entretiens, un analyseur de salaire et des cours.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "1 CV, téléchargements TXT",
            detail:
              "Un CV et une lettre de motivation, des téléchargements en TXT uniquement, ainsi qu'un partage et des statistiques limités.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Forfaits à la semaine ou à l'année",
            detail:
              "Prix selon le pays, avec CV, lettres de motivation et téléchargements PDF illimités. Les fiches des forfaits indiquent un paiement unique ; sa FAQ indique qu'un essai de 7 jours devient un abonnement mensuel sauf si tu annules.",
          },
        },
        {
          label: "Téléchargements",
          otto: OTTO.downloads,
          them: {
            answer: "TXT uniquement avec Free",
            detail:
              "Les téléchargements PDF sont inclus avec un forfait payant, et ses modèles se téléchargent en Word ou en PDF.",
          },
        },
      ],
      differences: [
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} Le forfait gratuit de Resume.io ne télécharge qu'en TXT.`,
        },
        {
          title: "Facturé au mois",
          text: "Otto Pro est facturé toutes les 2 semaines, tous les mois ou tous les 3 mois, et tu annules depuis ton compte. Resume.io vend un forfait d'une semaine ou d'un an.",
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [
        { label: "Page des tarifs de Resume.io" },
        { label: "Page d'accueil de Resume.io" },
      ],
    },
    enhancv: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Un créateur de CV par IA",
            detail:
              "Avec des suggestions de contenu, une vérification ATS et des retours sur le CV, l'adaptation avec un score de correspondance, la traduction, un générateur de lettres de motivation, de l'aide pour les entretiens, un site d'offres d'emploi et un suivi des candidatures.",
          },
        },
        {
          label: "Score",
          otto: OTTO.score,
          them: {
            answer: "Un score ATS",
            detail:
              "Ses retours sur le CV donnent un score ATS, et l'adaptation affiche un score de correspondance pour une offre d'emploi.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Gratuit pendant 7 jours",
            detail:
              "Tous les modèles et outils de design, les sections de base, jusqu'à 12 éléments de section, et la marque Enhancv.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Pro, prix selon le pays",
            detail:
              "Facturé au mois, tous les 3 mois ou tous les 6 mois. Ajoute jusqu'à 300 CV et lettres de motivation, les suggestions de contenu, la vérification ATS et les sections Pro, sans la marque.",
          },
        },
        {
          label: "Téléchargements",
          otto: OTTO.downloads,
          them: {
            answer: "PDF, pas Word",
            detail: "Sa FAQ indique que les CV se téléchargent en PDF.",
          },
        },
      ],
      differences: [
        {
          title: "Un forfait gratuit sans date de fin",
          text: "Le forfait Free d'Otto n'a pas de limite de durée. Le forfait Free d'Enhancv est valable 7 jours.",
        },
        SHOWN_SCORE,
      ],
      extras: [FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Page des tarifs d'Enhancv" }, { label: "Page d'accueil d'Enhancv" }],
    },
    novoresume: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Créateur de CV et de lettres",
            detail:
              "Avec des modèles graphiques, un vérificateur ATS qui note ton fichier, des outils de rédaction IA et un créateur de lettres de motivation avec Pro.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "1 CV, 1 page",
            detail:
              "8 modèles, 30 thèmes de couleurs, 2 crédits IA par mois et le vérificateur ATS. Il n'expire pas, et le PDF porte la marque Novoresume.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Pro, prix selon le pays",
            detail:
              "Au mois, au trimestre ou à l'année jusqu'à ce que tu annules, ou un Pass d'un mois facturé une seule fois. Pro ajoute jusqu'à 144 documents de 25 pages, tous les modèles, le créateur de lettres de motivation et 40 crédits IA par mois.",
          },
        },
        {
          label: "Téléchargements",
          otto: OTTO.downloads,
          them: {
            answer: "PDF à sa marque avec Free",
            detail:
              "Pro retire la marque. Un téléchargement qui te demande de passer à l'offre supérieure fonctionne une fois les fonctions Pro remplacées par des fonctions gratuites.",
          },
        },
      ],
      differences: [
        {
          title: "Des PDF gratuits sans marque",
          text: "Otto ne met aucune marque sur les PDF que tu télécharges gratuitement. Les PDF gratuits de Novoresume portent sa marque.",
        },
        SHOWN_SCORE,
      ],
      extras: [FREE_PDFS, EMPLOYER_JOBS],
      sources: [
        { label: "Page des tarifs de Novoresume" },
        { label: "Page d'accueil de Novoresume" },
      ],
    },
    zety: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: { answer: "Un créateur de CV en ligne" },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: { answer: "Une offre gratuite", detail: "Téléchargements en TXT uniquement." },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `${v.usd(1.95)} pour 14 jours`,
            detail: `L'essai se renouvelle à ${v.usd(25.95)} toutes les 4 semaines. Ou paie ${v.usd(71.4)} d'avance pour un an (${v.usd(5.95)} par mois). Une garantie satisfait ou remboursé de 14 jours.`,
          },
        },
        {
          label: "Téléchargements",
          otto: OTTO.downloads,
          them: {
            answer: "TXT uniquement avec Free",
            detail: "Les téléchargements PDF et Word demandent un forfait payant.",
          },
        },
      ],
      differences: [
        {
          ...FREE_PDFS,
          text: `${FREE_PDFS.text} L'offre gratuite de Zety ne télécharge qu'en TXT.`,
        },
        {
          title: "Un prix plus bas de mois en mois",
          text: `Otto Pro coûte ${v.proMonthly} par mois, facturé au mois. L'essai à ${v.usd(1.95)} de Zety se renouvelle à ${v.usd(25.95)} toutes les 4 semaines.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "Page des tarifs de Zety" }],
    },
    teal: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Une appli de CV",
            detail: "Avec un forfait gratuit et un forfait payant, Teal+.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: { answer: "Oui, un forfait gratuit" },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Teal+ : ${v.usd(13)} par semaine`,
            detail: `Ou ${v.usd(29)} tous les 30 jours, ou ${v.usd(79)} tous les 90 jours.`,
          },
        },
      ],
      differences: [
        {
          title: "Un prix mensuel plus bas",
          text: `Otto Pro coûte ${v.proMonthly} par mois. Teal+ coûte ${v.usd(29)} tous les 30 jours.`,
        },
      ],
      extras: [FREE_PDFS, SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [
        { label: "Centre d'aide de Teal, « Teal vs Teal+ »" },
        { label: "Blog de Teal, « Best resume apps »" },
      ],
    },
    canva: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Un outil de design généraliste",
            detail:
              "Les CV font partie de ce que tu peux créer avec ; il n'est pas conçu uniquement pour eux.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Gratuit, avec des modèles",
            detail: "Son forfait gratuit inclut des modèles gratuits.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Canva Pro, selon le pays",
            detail:
              "Les prix varient selon le pays : consulte la page des tarifs de Canva pour le tien.",
          },
        },
      ],
      differences: [
        {
          title: "Conçu pour les chercheurs d'emploi",
          text: "Otto est conçu uniquement pour les CV et les candidatures : il montre le texte que le logiciel de recrutement lit dans ton fichier et nomme chaque problème. Canva est un outil de design généraliste.",
        },
      ],
      extras: [READ_BACK, FREE_PDFS, EMPLOYER_JOBS],
      sources: [{ label: "Page des tarifs de Canva Pro" }],
    },
    simplify: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Offres et remplissage automatique",
            detail:
              "Des offres compatibles, Copilot pour remplir les candidatures dans ton navigateur, un suivi des candidatures relié à Gmail et un créateur de CV. Autopilot postule aux offres que tu choisis.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Oui, l'essentiel gratuit",
            detail:
              "La recherche d'offres et les correspondances, le remplissage de Copilot, le créateur de CV et le suivi des candidatures.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Simplify+ : ${v.usd(39.99)} par mois`,
            detail: `Ou ${v.usd(19.99)} par semaine, ou ${v.usd(89.99)} tous les 3 mois. Il ajoute l'adaptation du CV par IA, des lettres de motivation et des réponses par IA, des brouillons d'e-mails, des outils de recommandation et ${v.number(100)} crédits Autopilot par semaine.`,
          },
        },
        {
          label: "Candidature",
          otto: OTTO.apply,
          them: {
            answer: "Remplissage ou Autopilot",
            detail:
              "Copilot remplit les formulaires que tu envoies toi-même. Autopilot envoie les candidatures à ta place, avec un crédit utilisé pour chaque envoi.",
          },
        },
      ],
      differences: [
        {
          title: "Un prix mensuel plus bas",
          text: `Otto Pro coûte ${v.proMonthly} par mois. Simplify+ coûte ${v.usd(39.99)} par mois.`,
        },
        {
          title: "Des corrections par IA en Free",
          text: `Free inclut ${v.fixes} corrections de ligne par mois avec Otto. L'adaptation du CV par IA de Simplify est incluse dans Simplify+.`,
        },
      ],
      extras: [READ_BACK, SOURCED_NOTES],
      sources: [
        {
          label:
            "Centre d'aide de Simplify, « What's included in Simplify+ (features and pricing) »",
        },
        { label: "Centre d'aide de Simplify, « Autopilot credits and failed applications »" },
        { label: "FAQ de Simplify" },
      ],
    },
    huntr: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Suivi des candidatures et CV",
            detail:
              "Un suivi des offres, des contacts et des entretiens, avec un créateur de CV, des CV adaptés par IA, des lettres de motivation, un vérificateur de CV et le remplissage des candidatures.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Oui, toujours gratuit",
            detail: `CV de base illimités, export PDF, tous les modèles, 2 CV adaptés, suivi de ${v.number(100)} offres au maximum, et contacts et remplissages illimités.`,
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Pro : ${v.usd(40)} par mois`,
            detail: `Ou ${v.usd(90)} tous les 3 mois, ou ${v.usd(160)} tous les 6 mois. Il ajoute des CV adaptés illimités, des lettres de motivation par IA, des relectures du CV par IA et un suivi des offres illimité.`,
          },
        },
        {
          label: "Modèles",
          otto: OTTO.formats,
          them: { answer: "Tous gratuits" },
        },
      ],
      differences: [
        {
          title: "Un prix mensuel plus bas",
          text: `Otto Pro coûte ${v.proMonthly} par mois. Huntr Pro coûte ${v.usd(40)} par mois.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS, READ_BACK],
      sources: [{ label: "Page des tarifs de Huntr" }],
    },
    jobright: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Offres compatibles par IA",
            detail:
              "Des offres compatibles avec ton CV, le remplissage en un clic sur des logiciels de recrutement comme Workday, Greenhouse et Lever, des CV adaptés, des contacts pour être recommandé et un copilote IA, Orion.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Gratuit pour commencer",
            detail:
              "Ses pages t'invitent à l'essayer gratuitement ; les fonctions et limites dépendent de ton forfait.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Affichés dans ton compte",
            detail:
              "Ses pages indiquent plusieurs forfaits et te demandent d'y vérifier le détail, le prix et les conditions de renouvellement.",
          },
        },
        {
          label: "Offres d'emploi",
          otto: OTTO.jobs,
          them: {
            answer: "Correspondances par IA",
            detail:
              "Classées selon ton CV et tes préférences, plus une liste d'offres en télétravail aux États-Unis qu'il dit mise à jour toutes les heures.",
          },
        },
      ],
      differences: [
        {
          title: "Des prix affichés",
          text: `Les prix d'Otto sont publics : Pro coûte ${v.proMonthly} par mois, ${v.proTwoWeeks} pour 2 semaines ou ${v.proThreeMonths} pour 3 mois. Les pages de Jobright te demandent de vérifier le détail et le prix du forfait dans ton compte.`,
        },
      ],
      extras: [FREE_PDFS, SHOWN_SCORE, READ_BACK],
      sources: [
        { label: "Page d'accueil de Jobright" },
        { label: "Page des offres compatibles par IA de Jobright" },
        { label: "Page du créateur de CV par IA de Jobright" },
        { label: "Page du remplissage automatique de Jobright" },
        { label: "Page des recommandations de Jobright" },
        { label: "Page des offres en télétravail de Jobright" },
      ],
    },
    lazyapply: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Candidature automatique",
            detail:
              "Son Job GPT postule à ta place sur des sites comme Greenhouse, Dice, Indeed et ZipRecruiter, avec des e-mails pour demander une recommandation et un tableau de statistiques.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Pas de forfait gratuit",
            detail:
              "Tous les forfaits se paient à l'année. Sa recherche d'offres en télétravail est gratuite.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Dès ${v.usd(99)} par an`,
            detail: `Basic : ${v.usd(99)} par an pour ${v.number(15)} candidatures par jour. Premium : ${v.usd(149)} pour ${v.number(150)} par jour. Ultimate : ${v.usd(999)} pour ${v.number(1500)} par jour. Remboursement possible sous 30 jours.`,
          },
        },
        {
          label: "Candidature",
          otto: OTTO.apply,
          them: {
            answer: "Postule à ta place",
            detail:
              "Il remplit et envoie les candidatures avec tes informations ; le nombre par jour dépend du forfait.",
          },
        },
      ],
      differences: [
        {
          title: "Un forfait gratuit",
          text: "Le forfait Free d'Otto vérifie, corrige et télécharge un CV sans frais. Tous les forfaits de LazyApply se paient à l'année.",
        },
        {
          title: "Tu envoies chaque candidature",
          text: "Otto remplit le formulaire et te laisse la vérification finale et le bouton Envoyer. LazyApply envoie les candidatures à ta place.",
        },
      ],
      extras: [EMPLOYER_JOBS, SHOWN_SCORE],
      sources: [{ label: "Page des tarifs de LazyApply" }],
    },
    careerflow: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Une boîte à outils carrière",
            detail:
              "Un créateur de CV par IA, un suivi des candidatures, un optimiseur LinkedIn, des lettres de motivation par IA, le remplissage automatique, un suivi du réseau et des simulations d'entretien par IA.",
          },
        },
        {
          label: "Score",
          otto: OTTO.score,
          them: {
            answer: "Un score ATS",
            detail: "Premium ajoute un score ATS et un analyseur de mots-clés.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Basic, avec des limites",
            detail:
              "L'extension Chrome, la recherche de recruteurs et des guides, avec suivi des candidatures, remplissage, créateur de CV et analyse des compétences manquantes limités, et une analyse de base du profil LinkedIn et du CV.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Premium : ${v.usd(23.99)} par mois`,
            detail: `Ou ${v.usd(8.99)} par semaine, ${v.usd(54.99)} tous les 3 mois ou ${v.usd(172.99)} par an. Premium Plus, avec les simulations d'entretien par IA, coûte ${v.usd(44.99)} par mois.`,
          },
        },
      ],
      differences: [
        {
          title: "Un prix plus bas de mois en mois",
          text: `Otto Pro coûte ${v.proMonthly} par mois. Careerflow Premium coûte ${v.usd(23.99)} par mois.`,
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS, FREE_PDFS],
      sources: [{ label: "Page d'accueil de Careerflow, avec forfaits et prix" }],
    },
    flowcv: {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Un créateur de CV",
            detail: "Avec des modèles, l'export en PDF et des lettres de motivation.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Oui, 1 CV",
            detail:
              "Et 1 lettre de motivation, avec téléchargements PDF illimités, tous les modèles et sans filigrane.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: `Pro : ${v.usd(5)} par mois`,
            detail: `Facturé à l'année, ${v.usd(60)}. Ajoute des CV et des lettres de motivation illimités, un suivi de candidatures et des outils de rédaction par IA.`,
          },
        },
      ],
      differences: [
        {
          title: "Des offres trouvées pour toi",
          text: `Le forfait Pro de FlowCV propose un suivi pour les offres que tu trouves. Otto trouve aussi des offres ouvertes chaque jour et les compare à ton CV : tes ${v.freeJobMatches} plus proches sur Free, toutes sur Pro.`,
        },
        {
          title: "Des candidatures préremplies",
          text: "Avec Pro, Otto pour Chrome remplit la candidature à partir de ton CV sur le formulaire de l'offre, puis tu vérifies et tu cliques sur Envoyer. La page des tarifs de FlowCV ne mentionne pas le remplissage de formulaires.",
        },
      ],
      extras: [SHOWN_SCORE, EMPLOYER_JOBS],
      sources: [{ label: "Tarifs de FlowCV" }, { label: "Page d'accueil de FlowCV" }],
    },
    "reactive-resume": {
      rows: [
        {
          label: "Ce que c'est",
          otto: OTTO.what,
          them: {
            answer: "Un créateur open source",
            detail: "Un créateur de CV gratuit, sous licence MIT, que tu peux héberger toi-même.",
          },
        },
        {
          label: "Forfait gratuit",
          otto: OTTO.free,
          them: {
            answer: "Gratuit, sans offre payante",
            detail: "18 modèles, avec export en PDF, Word, Markdown et JSON.",
          },
        },
        {
          label: "Forfaits payants",
          otto: OTTO.paid,
          them: {
            answer: "Aucun forfait payant",
            detail:
              "Ses fonctions d'IA utilisent ta propre clé d'un fournisseur comme OpenAI ou Anthropic, payée à ce fournisseur.",
          },
        },
      ],
      differences: [
        {
          title: "L'IA sans ta propre clé",
          text: `L'IA de Reactive Resume demande ta propre clé d'un fournisseur d'IA. L'aide par IA d'Otto est incluse dans le forfait : ${v.fixes} corrections de ligne par mois sur Free, davantage sur Pro.`,
        },
        {
          title: "Des offres trouvées pour toi",
          text: "Otto trouve des offres ouvertes chaque jour et les compare à ton CV. La page d'accueil de Reactive Resume ne mentionne pas de recommandation d'offres.",
        },
      ],
      extras: [EMPLOYER_JOBS, SHOWN_SCORE],
      sources: [{ label: "Page d'accueil de Reactive Resume" }],
    },
  };
}
