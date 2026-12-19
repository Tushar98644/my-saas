import type { Messages } from "..";
import type { Translation } from "../../types";

// The sign-in page around the form, in French.
export default {
  title: "Connecte-toi ou commence gratuitement",
  note: "Connecte-toi avec Google, ou reçois un code à 6 chiffres par e-mail. Aucun mot de passe à retenir.",
  alertTitle: "Connecte-toi pour activer ton alerte",
  alertNote:
    "Tes choix sont conservés. Tu reviens à ta recherche, et l'alerte est enregistrée dans ton compte.",
  heading: "Ce que t'offre un compte gratuit",
  get: {
    save: "Enregistrer ton CV et le modifier sur n'importe quel ordinateur",
    fit: "Voir les {count} offres ouvertes qui lui correspondent le mieux",
    tailor: "Adapter ton CV à {count} offres par mois",
    track: "Suivre chaque offre à laquelle tu postules",
    email:
      "Recevoir le lundi par e-mail les nouvelles offres qui te correspondent, si tu le souhaites",
  },
} satisfies Translation<Messages["boardSignIn"]>;
