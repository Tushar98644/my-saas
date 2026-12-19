import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  tip: {
    position: "{position} de {total}",
    skip: "Saltar consejos",
    back: "Atrás",
    next: "Siguiente",
    done: "Entendido",
  },
  studio: {
    "read-text": {
      title: "Lo que lee el software de selección",
      body: "Así lee tu archivo el software de selección. Lo que falta aquí también les falta a los reclutadores.",
    },
    "fix-with-otto": {
      title: "Corrige una línea con Otto",
      body: "Las etiquetas marcan las líneas que hay que mejorar. Te pido los datos y la reescribo. Nunca invento números.",
    },
    tailor: {
      title: "Adapta a un empleo",
      body: "Pega el enlace de una oferta. Te muestro qué pide y te ayudo a agregar lo que de verdad tienes.",
    },
    download: {
      title: "Descarga gratis",
      body: "Tu PDF es gratis, siempre. Después lo reviso otra vez para mostrarte qué cambió.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
