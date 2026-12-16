import type { Messages } from "..";
import type { Translation } from "../../types";

// The home page's hero, product window, open-jobs strip and Works-with marquee, in French.
export default {
  announce: {
    tag: "Nouveau",
    text: "<b>Swipe</b> tes offres compatibles",
  },
  title: { line1: "Trouver un emploi,", line2: "enfin amusant." },
  sub: "Swipe à droite les offres qui collent à ton CV. Otto adapte ton CV et ta lettre de motivation pour chaque oui, et remplit la candidature. <b>Chaque offre se décide en quelques secondes.</b>",
  cta: {
    add: "Ajouter mon CV",
    continueWith: "Continuer avec {title}",
    extension: "Installer l'extension Chrome",
  },
  assure: {
    card: "Sans carte bancaire",
    direct: "Des offres venues des sites carrières des entreprises",
    submit: "C'est toujours toi qui cliques sur Envoyer",
    mcp: "Fonctionne dans Claude et ChatGPT (MCP)",
  },
  tabs: {
    label: "Voir Otto au travail",
    long: { jobs: "Offres pour toi", chrome: "Otto pour Chrome" },
    short: { jobs: "Emplois", chrome: "Chrome" },
  },
  sample: {
    data: "Données d'exemple",
    tag: "Exemple",
    site: "Site d'exemple",
    form: "Formulaire d'exemple",
  },
  // The app's own sidebar words (dashboard nav), so the sample screens match the app.
  app: {
    newResume: "Nouveau CV",
    nav: {
      home: "Accueil",
      resumes: "CV",
      jobs: "Emplois",
      applications: "Candidatures",
    },
  },
  jobs: {
    northwind: {
      title: "Designer produit senior",
      place: "Londres · Hybride",
      why: "Demande des design systems, comme ton dernier poste.",
    },
    fabrikam: {
      title: "Designer produit, Paiements",
      place: "Télétravail (Royaume-Uni)",
      why: "Le même type de poste que le tien.",
    },
    tailspin: {
      title: "Designer UX, Croissance",
      place: "Londres · Sur site",
      why: "Cherche de la recherche utilisateur, que ton CV montre.",
    },
  },
  match: {
    strong: "Très bonne correspondance",
    good: "Bonne correspondance",
  },
  jobsView: {
    sr: "Exemple de la page Emplois d'Otto : des offres classées selon le CV, chacune avec la raison pour laquelle elle correspond, dans une liste à côté d'une carte.",
    eyebrow: "Tes correspondances",
    open: "{count} offres ouvertes",
    updated: "mis à jour le {date}",
    ranked: "Classées selon ton CV",
    title: "Emplois",
    lede: "Des offres ouvertes issues des pages carrières des entreprises, classées selon leur correspondance avec ton CV.",
    cards: "Cartes",
    swipe: {
      sr: "Cartes d'exemple : trois offres d'exemple à passer ou enregistrer, une par une.",
      hint: "Fais glisser la carte ou touche un bouton.",
      pass: "Passer",
      save: "Enregistrer",
      stampYes: "INTÉRESSÉ",
      stampNo: "JE PASSE",
      picks: "Tes choix",
      picksEmpty: "Swipe à droite et l'offre arrive ici, prête à adapter.",
      done: "C'était l'exemple. Ajoute ton CV pour swiper tes vraies offres.",
      again: "Recommencer",
      left: "Encore {count}",
    },
    map: "Carte",
    found: "<b>J'ai trouvé 6 offres qui correspondent à ton CV.</b> 6 sont nouvelles aujourd'hui.",
    looking: "Tu cherches :",
    chips: {
      level: "Senior",
      field: "Designer produit",
      place: "Londres ou télétravail",
    },
    tailor: "Adapter mon CV",
    save: "Enregistrer",
  },
  chrome: {
    sr: "Exemple de formulaire de candidature sur {site}, rempli par Otto pour Chrome à partir d'un CV adapté et de réponses enregistrées. La question sur le visa t'attend, et Otto ne clique jamais sur Envoyer.",
    nav: { careers: "Carrières", teams: "Équipes", life: "La vie chez {company}" },
    kicker: "Design · Londres · Hybride",
    apply: "Postuler",
    fields: {
      name: "Nom complet",
      email: "E-mail",
      resume: "CV",
      visa: "As-tu besoin d'un visa pour travailler au Royaume-Uni ?",
      select: "Choisir…",
      why: "Pourquoi veux-tu travailler ici ?",
    },
    needs: "À toi de répondre",
    answer:
      "Mon travail sur le tunnel de paiement chez {before} portait sur des systèmes de design qui passent à l'échelle, et c'est exactement ce que {company} recherche",
    fromSaved: "Tiré de tes réponses enregistrées",
    submit: "Envoyer la candidature",
    onlyYou: "C'est toi qui cliques ici",
    filling: "<b>Remplissage du formulaire.</b> Vérifie chaque réponse avant d'envoyer.",
    steps: {
      contact: "Coordonnées",
      resume: "CV adapté",
      links: "Liens",
      answers: "Réponses enregistrées",
      visa: "Question sur le visa",
      review: "Ta relecture",
    },
    never: "<b>Otto ne clique jamais sur Envoyer.</b> Il s'arrête ici et t'attend.",
  },
  phone: {
    jobs: {
      sr: "Exemple de la page Emplois d'Otto : des offres classées selon le CV, chacune avec la raison pour laquelle elle correspond.",
    },
    chrome: {
      sr: "Exemple de formulaire de candidature sur {site}, rempli par Otto pour Chrome. La question sur le visa t'attend, et c'est toi qui cliques sur Envoyer.",
      lede: "<b>Rempli par Otto.</b> C'est toi qui cliques sur Envoyer.",
      why: "Pourquoi {company}",
      saved: "Réponse enregistrée",
    },
  },
  proof: {
    region: "Offres ouvertes et où Otto fonctionne",
    label: "Offres ouvertes qu'Otto peut classer pour toi",
    count: "{count} offres ouvertes",
    source: "Depuis notre liste d'offres",
    updated: "· mise à jour le {date}",
    worksWith: "Fonctionne avec",
    fillsOn: "Remplit les formulaires sur",
    findFrom: "Trouve des offres depuis",
  },
  promises: {
    submit: {
      title: "C'est toi qui envoies.",
      text: "Otto remplit les formulaires et rédige les messages. Rien ne part avant que tu l'envoies.",
    },
    deleted: {
      title: "Lu, puis supprimé.",
      text: "La vérification gratuite lit ton fichier, puis le supprime.",
    },
    numbers: {
      title: "Aucun chiffre inventé.",
      text: "Quand une ligne a besoin d'un chiffre, Otto te demande le vrai.",
    },
  },
  marquee: {
    lead: {
      sites: "Otto fonctionne sur <b>les sites d'emploi que tu utilises déjà</b>",
      apps: "et dans <b>les applis d'IA avec lesquelles tu discutes</b>.",
    },
    label: "Sites et applis avec lesquels Otto fonctionne",
    kinds: {
      fills: "Remplit les formulaires",
      inside: "Fonctionne dedans",
      matches: "Montre les offres",
      source: "Source d'offres",
    },
  },
} satisfies Translation<Messages["homeHero"]>;
