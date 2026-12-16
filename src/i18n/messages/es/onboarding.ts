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
  dashboard: {
    setup: {
      title: "Lo siguiente",
      none: "Lo que sigue, de lo más importante a lo menos. Cada fila desaparece cuando la terminas.",
      steps: {
        one: "Currículum, puesto y lugar, la extensión y tus coincidencias. Tu {count} paso se marca solo.",
        other:
          "Currículum, puesto y lugar, la extensión y tus coincidencias. Tus {count} pasos se marcan solos.",
      },
    },
    matches: {
      title: "Tus nuevas coincidencias",
      body: "Ofertas que encajan con tu currículum, las mejores primero. Otto busca nuevas cada día.",
    },
    extension: {
      title: "La extensión de Chrome",
      body: "Muestra tu compatibilidad en cualquier oferta. Luego Rellenar con Otto completa la solicitud.",
    },
    jobs: {
      title: "Empleos para ti",
      body: "Empleos abiertos de las bolsas de las empresas, ordenados según cuánto encajan con tu currículum.",
    },
    applications: {
      title: "Postulaciones",
      body: "Tu tablero se llena solo desde Empleos y la extensión. Mueve cada oferta según te respondan.",
    },
    ask: {
      title: "Pregunta a Otto",
      body: "Tu asistente personal. Pregúntale a Otto lo que quieras sobre empleos, tu currículum o tus postulaciones.",
    },
  },
} satisfies Translation<Messages["onboarding"]>;
