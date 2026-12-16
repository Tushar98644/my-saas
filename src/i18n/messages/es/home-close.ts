import type { Messages } from "..";
import type { Translation } from "../../types";

export default {
  cta: {
    check: "Añadir mi currículum",
    continueWith: "Seguir con {title}",
  },
  pricing: {
    eyebrow: "Precios",
    title: "Empieza gratis.",
    dim: "Paga cuando la búsqueda se intensifique.",
    lead: "<b>{free} incluye la revisión del currículum y tus {matches} empleos más afines.</b> {pro} suma todos los empleos afines, Rellenar con Otto y Redactar con Otto en Chrome, y más adaptaciones.",
    trialLead: "Prueba {pro} {days} días por {price}.",
    compare: "Comparar todos los planes",
    audience: {
      free: "Para un primer vistazo.",
      pro: "Para una búsqueda activa.",
      max: "Para una búsqueda intensa.",
    },
    noCard: "Sin tarjeta",
    perMonth: "/ mes",
    perMonthSpoken: "al mes",
    perYear: "/ año",
    perYearSpoken: "al año",
    yearly: "o {price} al año",
    trialTag: "{price} por {days} días",
    tryFor: "Prueba {plan} por {price}",
    choose: "Elegir {plan}",
    eachMonth: "Cada mes",
    features: {
      check: "<b>Revisión del currículum</b>, como lo lee el software de selección",
      fixes: {
        one: "<b>{count}</b> corrección de línea",
        other: "<b>{count}</b> correcciones de línea",
      },
      matches: "Tus <b>{count} empleos</b> más afines",
      freeFiles: "{resumes}, {templates}, en PDF",
      tailored: {
        one: "<b>{count}</b> currículum adaptado",
        other: "<b>{count}</b> currículums adaptados",
      },
      fill: "<b>Rellenar con Otto</b> y <b>Redactar con Otto</b> en los formularios de postulación",
      everyMatch: "<b>Todos</b> los empleos afines, con filtros",
      proFiles: "{resumes} y archivos Word",
      everything: "Todo lo de {plan}, y más:",
      resumes: { one: "{count} currículum", other: "{count} currículums" },
      templates: { one: "{count} plantilla", other: "{count} plantillas" },
      tracked: { one: "{count} empleo en seguimiento", other: "{count} empleos en seguimiento" },
    },
    notes: {
      dollars: "Precios en dólares estadounidenses",
      trial: {
        one: "La prueba de {price} incluye {count} currículum adaptado",
        other: "La prueba de {price} incluye {count} currículums adaptados",
      },
      cancel: "Cancela cuando quieras",
    },
  },
  closing: {
    otterAlt: "Otto, la nutria",
    title: "Deja que Otto encuentre tu próximo empleo.",
    lead: "Sube tu currículum una vez y luego instala la extensión. <b>Sin tarjeta.</b>",
    add: "Añadir mi currículum",
    extension: "Instalar la extensión de Chrome",
  },
  footer: {
    tagline: "Toda tu búsqueda de empleo en un solo lugar. Otto redacta. Tú decides.",
    groups: {
      explore: "Explorar",
      company: "Empresa",
    },
    links: {
      resumeCheck: "Revisión del currículum",
      jobs: "Empleos y mapa",
      chrome: "Otto para Chrome",
      resumeChecker: "Revisor de currículum",
      connector: "Conector Otto Jobs",
      contact: "Contacto",
    },
  },
} satisfies Translation<Messages["homeClose"]>;
