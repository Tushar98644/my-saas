import type { Messages } from "..";
import type { Translation } from "../../types";

// Words shared by every page, in French.
export default {
  skipToContent: "Aller au contenu",
  otto: "Otto la loutre",
  video: { play: "Lecture", pause: "Pause" },
  brand: {
    tagline: "Toute ta recherche d'emploi, au même endroit.",
    description:
      "Otto trouve chaque jour des offres qui correspondent à ton CV. Son extension Chrome montre ta compatibilité sur chaque offre et remplit la candidature pour que tu la vérifies et l'envoies.",
  },
  toast: { region: "Notifications", dismiss: "Fermer" },
} satisfies Translation<Messages["common"]>;
