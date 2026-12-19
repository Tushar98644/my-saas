import type { Messages } from "..";
import type { Translation } from "../../types";

// The Pricing page, in Spanish.
export default {
  h1: "Gratis para buscar. Pro para postularte.",
  lede: "Leer todos los empleos es gratis, todo el tiempo que quieras. Cuando quieras postularte, Pro abre los enlaces, adapta tu currículum y llena los formularios.",
  free: "Gratis",
  freeGets: {
    jobs: "Todos los empleos abiertos, con su descripción completa",
    pages: "Todas las empresas, cuánto pagan los empleos y el mapa",
    fit: "Los {count} empleos que mejor encajan con tu currículum",
    resume: {
      one: "{count} currículum guardado, adaptado a {tailor} empleos al mes",
      other: "{count} currículums guardados, adaptados a {tailor} empleos al mes",
    },
    track: "Una lista de todos los empleos a los que te postulaste",
    tools: "Todas las herramientas gratis, sin necesidad de cuenta",
  },
  browse: "Ver empleos",
  per: {
    "2week": "por 2 semanas",
    month: "al mes",
    "3month": "por 3 meses",
  },
  adds: "Todo lo del plan gratis, y además:",
  proGets: {
    fit: "Todos los empleos que encajan con tu currículum, no solo {count}",
    links: "El enlace para postularte en cada empleo, directo a la oferta original",
    resumes: "{count} currículums al mes, cada uno adaptado a un empleo",
    letters: "{count} cartas de presentación y respuestas de formularios al mes",
    forms: "Formularios completados en Chrome; tú revisas y envías",
    saved: "Empleos guardados, para volver a ellos",
    formats: "Los {formats} formatos, {resumes} currículums y descargas en Word",
  },
  suggested: "Sugerido",
  save: "Ahorra {amount}",
  get: "Obtener Pro por {period}",
  usd: "Los precios están en dólares estadounidenses.",
  questions: "Preguntas",
  faq: {
    cancel: {
      q: "¿Cómo cancelo?",
      a: "Desde la página de tu cuenta, cuando quieras. Conservas tu plan hasta el final del período que pagaste y no se te vuelve a cobrar.",
    },
    tax: {
      q: "¿Pagaré impuestos aparte?",
      a: "Según dónde vivas, al pagar puede sumarse el impuesto sobre las ventas o el IVA. Los precios están en dólares estadounidenses y tu banco puede convertirlos a tu moneda.",
    },
    payments: {
      q: "¿Quién gestiona los pagos?",
      a: "{merchant}, nuestro comerciante registrado (merchant of record). Procesa tu pago en su propia página de pago, te envía los recibos y gestiona el impuesto sobre las ventas o el IVA, y en el estado de cuenta de tu tarjeta el cargo aparece a su nombre, empezando con {prefix}. Nunca vemos el número completo de tu tarjeta.",
    },
    refund: {
      q: "¿Puedo obtener un reembolso?",
      a: "Las solicitudes de reembolso las gestiona {merchant}, nuestro comerciante registrado, según sus <link>términos para compradores</link>. También puedes cancelar cuando quieras desde la página de tu cuenta y no se te volverá a cobrar. Consulta nuestra <link>política de reembolsos</link>.",
    },
    change: {
      q: "¿Puedo cambiar cada cuánto pago?",
      a: "No a mitad de un período. Cancela desde la página de tu cuenta y conservas Pro hasta el final del período que pagaste; después elige 2 semanas, 1 mes o 3 meses.",
    },
    resumes: {
      q: "¿Qué pasa con mis currículums si cancelo?",
      a: "Nada. Siguen siendo tuyos, y puedes seguir editándolos y descargándolos gratis.",
    },
  },
} satisfies Translation<Messages["boardPricing"]>;
