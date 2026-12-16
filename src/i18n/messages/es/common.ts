import type { Messages } from "..";
import type { Translation } from "../../types";

// Words shared by every page, in Spanish.
export default {
  skipToContent: "Saltar al contenido",
  otto: "Otto, la nutria",
  video: { play: "Reproducir", pause: "Pausar" },
  brand: {
    tagline: "Toda tu búsqueda de empleo, en un solo lugar.",
    description:
      "Otto encuentra cada día empleos que encajan con tu currículum. Su extensión para Chrome muestra tu compatibilidad en cualquier oferta y rellena la postulación para que la revises y la envíes.",
  },
  referral: {
    rewardedTitle: "Tú y tu amigo recibieron extras",
    rewarded:
      "Cada uno recibe {fix} correcciones de línea y {tailor} versiones adaptadas más.",
    pendingTitle: "Te uniste con una invitación",
    pending:
      "Revisa un currículum y los dos reciben {fix} correcciones de línea y {tailor} versiones adaptadas más.",
  },
  toast: { region: "Notificaciones", dismiss: "Cerrar" },
} satisfies Translation<Messages["common"]>;
