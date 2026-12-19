// La page « À propos » (/about) en français : src/i18n/messages/en/about.ts.
export default {
  meta: {
    title: "À propos d'Otto Sensei : qui le fait et son financement",
    description:
      "Otto Sensei est fait par Tushar, son fondateur. Ce que fait Otto, ce qu'il ne fait jamais, son financement par les offres {pro}, et nous écrire.",
  },
  crumb: "À propos",
  eyebrow: "À propos",
  title: "Qui fait",
  titleEm: "{brand}",
  intro:
    "Otto Sensei est fait par Tushar, son fondateur. Otto trouve les offres qui collent à ton CV, te montre ce que les logiciels de recrutement vont manquer et adapte ton CV à chaque offre. C'est toujours toi qui cliques sur Envoyer.",
  does: {
    title: "Ce que fait Otto",
    items: {
      jobs: "Chaque jour, il compare à ton CV les offres ouvertes des sites carrières des entreprises et des flux d'offres publics.",
      check:
        "Il te montre le texte que les logiciels de recrutement tirent de ton CV, et quels contrôles du fichier passent ou échouent.",
      tailor: "Il adapte ton CV à une offre et rédige la lettre de motivation qui va avec.",
      fill: "Avec {pro}, Otto pour Chrome remplit le formulaire de candidature à partir de ton CV, pour que tu le vérifies.",
    },
  },
  doesnt: {
    title: "Ce qu'Otto ne fait jamais",
    items: {
      apply:
        "Il ne postule jamais à ta place. Otto remplit les formulaires et rédige des notes ; rien ne part avant que tu cliques sur Envoyer.",
      numbers:
        "Il n'invente pas de chiffres. Quand une ligne en demande un, Otto te demande le vrai.",
      keep: "Il ne garde pas le fichier d'un test gratuit. Le test lit ton fichier, puis le supprime. Ton CV n'est gardé que si tu l'enregistres dans un compte.",
    },
  },
  free: {
    title: "Des tests gratuits, sans compte",
    text: "Le test du CV et le test de compatibilité sont gratuits, sans compte, sans e-mail et sans carte bancaire.",
  },
  paid: {
    title: "Comment Otto est financé",
    text: "Par les personnes qui choisissent {pro}. Il n'y a pas de publicité, et nous ne vendons pas tes données ni ne les partageons à des fins publicitaires. <link>Voir les offres</link> ou lire <link>la politique de confidentialité</link>.",
  },
  contact: {
    title: "Nous contacter",
    text: "Questions, bugs ou idées : écris à <link>{email}</link>.",
  },
  founderAlt: "Tushar, le fondateur d'Otto Sensei",
  action: "Ajouter mon CV",
  closing: {
    title: "Vois comment les logiciels de recrutement lisent ton CV",
    otto: "Otto qui lit un CV",
    note: "Gratuit, sans compte.",
  },
} as const;
