import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  page: {
    title: "Lettres",
    and: "{list} et {last}",
    write: "Écrire",
    noResume: "J'ai besoin d'un CV pour écrire. Ajoutes-en un, puis reviens ici.",
    jobs: { one: "{count} offre", other: "{count} offres" },
    from: "à partir de « {title} »",
    newest: "Affichage de tes {shown} plus récents enregistrés sur {total}.",
    loading: "Chargement de tes lettres",
  },
  counts: {
    letter: { one: "{count} lettre", other: "{count} lettres" },
  },
  kinds: {
    letter: "Lettre de motivation",
  },
  picker: "Quoi écrire",
  targets: {
    untitled: "Offre sans titre",
    savedJob: "offre enregistrée",
    tailoredCopy: "copie adaptée",
    saved: "Otto utilise l'offre enregistrée avec ta copie adaptée.",
    feed: "Otto lit l'offre depuis ton onglet Emplois.",
    link: "Otto lit l'offre depuis son lien.",
    paste: "Aucune offre n'est enregistrée pour celle-ci. Colle son lien ou son texte ci-dessous.",
    for: "Pour",
    another: "Une autre offre : colle son lien",
  },
  quick: {
    unkept: {
      letter: "Impossible de garder cette lettre",
    },
  },
  boxes: {
    placeholder: "Colle l'offre ou son lien",
    question: "La question, telle que la candidature la pose",
  },
  write: {
    letterTitle: "Écrire une lettre de motivation",
    letterNote:
      "J'écris environ 200 mots à partir de ton CV et de cette offre, sans rien inventer.",
    letterLabel: "Écrire ma lettre",
    sent: ", la version que tu as envoyée.",
    tailored: ", la copie adaptée à cette offre.",
    lastEdited: ", le CV que tu as modifié en dernier.",
    resume: "CV à partir duquel écrire",
    tailoredOption: "{title} (adapté)",
    writtenFrom: "Écrit à partir de <b>{title}</b>",
    another: "Utiliser un autre CV",
    question: "La question",
    pasteBelow: "{failure} Colle plutôt l'offre ci-dessous.",
    tooShort: "Cette offre est trop courte pour écrire.",
    upload: "Importer un CV",
  },
  reader: {
    from: "D'après « {source} »",
    setStyle: "Définir ton style",
    styleParts: {
      tones: { natural: "Naturel", warm: "Chaleureux", direct: "Direct", formal: "Formel" },
      lengths: { standard: "Standard", shorter: "Plus court" },
      spellings: { us: "Anglais américain", uk: "Anglais britannique" },
      notes: "tes notes",
      join: " · ",
    },
    saving: "Enregistrement…",
    saved: "Enregistré",
    download: "Télécharger le PDF",
    again: "Réécrire",
    note: "Note : {count} sur {max}",
    words: { one: "{count} mot", other: "{count} mots" },
    all: "Toutes les lettres",
    post: "Offre",
    copy: "Copier",
    writtenFrom:
      "La voici, écrite à partir de « {source} ». Relis-la une fois, puis copie-la ou envoie-la par e-mail.",
    unsaved: "Non enregistré sur ton compte",
    subject: "Objet",
    email: "E-mail",
    question: "Question",
    actions: "Actions rapides",
  },
} satisfies Translation<Messages["letters"]>;
