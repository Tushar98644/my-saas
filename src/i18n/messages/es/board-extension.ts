import type { Messages } from "..";
import type { Translation } from "../../types";

// The Chrome extension's page, in Spanish.
export default {
  h1: "Postúlate en el sitio de la empresa. Otto llena el formulario.",
  lede: "Otto para Chrome compara cada oferta con tu currículum, justo donde la lees. Con Pro, llena la postulación y adjunta tu currículum. Tú revisas cada respuesta y presionas enviar.",
  add: "Agregar a Chrome, gratis",
  seeHow: "Ver cómo funciona",
  needs: "Necesitas una cuenta gratis de Otto Sensei. En 9 idiomas.",
  again: "Ver de nuevo",
  how: "Cómo funciona la postulación",
  steps: {
    open: {
      title: "Abre una oferta de empleo",
      text: "En un sitio de empleo o en la página de una empresa. La insignia de Otto muestra tu compatibilidad, sin hacer clic.",
    },
    fill: {
      title: "Presiona Rellenar con Otto",
      text: "Llena el formulario con tu currículum y tus respuestas guardadas, y adjunta la copia que adaptaste para ese empleo.",
    },
    check: {
      title: "Revisa y envía",
      text: "Puedes editar cada respuesta. Otto nunca envía una postulación por ti.",
    },
  },
  does: "Qué hace",
  free: "Gratis",
  pro: "Pro",
  features: {
    match: {
      title: "Tu compatibilidad en cada oferta",
      text: "Cuántas de las habilidades de la oferta muestra tu currículum, como «7 de 9 habilidades encontradas», y cuáles faltan.",
    },
    rights: {
      title: "Si puedes aceptar el empleo",
      text: "Una línea clara sobre permisos de trabajo, como «Requiere permiso de trabajo en EE. UU.», antes de que le dediques tiempo.",
    },
    save: {
      title: "Guarda el empleo",
      text: "Un clic lo agrega a tu tablero de Otto con una copia de la oferta, porque las ofertas se retiran.",
    },
    fill: {
      title: "Rellenar con Otto",
      text: "Llena los formularios con tu currículum y las respuestas que guardaste, y adjunta tu currículum.",
    },
    draft: {
      title: "Redactar con Otto",
      text: "Escribe una primera respuesta a cada pregunta abierta a partir de tu currículum. Tú la editas antes de enviar.",
    },
    private: {
      title: "Privado por defecto",
      text: "La comparación se hace en tu computadora. Revisar una oferta no envía nada a ningún lado; solo Guardar y Rellenar se conectan con tu cuenta.",
    },
  },
  end: {
    title: "Encuentra el empleo aquí. Postúlate allá, más rápido.",
    text: "Mira todos los empleos abiertos en Otto y deja que la extensión se encargue del formulario en el sitio de la empresa.",
  },
  browse: "Ver empleos",
} satisfies Translation<Messages["boardExtension"]>;
