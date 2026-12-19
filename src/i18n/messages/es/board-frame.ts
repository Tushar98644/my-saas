import type { Messages } from "..";
import type { Translation } from "../../types";

// The board's nav and the Get Pro sheet, in Spanish.
export default {
  close: "Cerrar",
  nav: {
    main: "Principal",
    jobs: "Empleos",
    myJobs: "Mis empleos",
    resumes: "Currículums",
    companies: "Empresas",
    salaries: "Sueldos",
    map: "Mapa",
    tools: "Herramientas",
    pricing: "Precios",
    signIn: "Ingresar",
    addResume: "Agregar mi currículum",
    saved: "Guardados",
    savedJobs: "Empleos guardados",
    getPro: "Obtener Pro",
    menu: "Menú",
    closeMenu: "Cerrar menú",
    account: "Cuenta, {email}",
    accountBilling: "Cuenta y facturación",
    deleted: "Eliminados recientemente",
    feedback: "Enviar comentarios",
    signOut: "Cerrar sesión",
    pro: "Pro",
    free: "Plan gratis",
  },
  pro: {
    title: "Obtener Pro",
    already: "Ya tienes Pro. Tienes acceso a todo en la bolsa de trabajo.",
    why: "Pro encuentra todos los empleos que encajan con tu currículum y te ayuda a postularte.",
    get1: "Todos los empleos que encajan con tu currículum, no solo {count} al día",
    get2: "{resumes} currículums adaptados y {letters} cartas de presentación al mes",
    get3: "Formularios completados en Chrome a partir de tu currículum; tú revisas y envías",
    get4: "El enlace para postularte en cada empleo",
    get5: "Empleos guardados, para volver a ellos",
    howLong: "¿Por cuánto tiempo lo necesitas?",
    period: {
      "2week": "2 semanas",
      month: "1 mes",
      "3month": "3 meses",
    },
    renews: {
      "2week":
        "Se renueva cada 2 semanas hasta que canceles, cuando quieras desde tu cuenta. Pueden aplicarse impuestos.",
      month:
        "Se renueva cada mes hasta que canceles, cuando quieras desde tu cuenta. Pueden aplicarse impuestos.",
      "3month":
        "Se renueva cada 3 meses hasta que canceles, cuando quieras desde tu cuenta. Pueden aplicarse impuestos.",
    },
    perWeek: "Cerca de {price} por semana",
    closed: "Pro no se puede comprar en este momento. Intenta más tarde.",
    signIn: "Ingresar para obtener Pro",
    opening: "Abriendo el pago…",
    per: {
      "2week": "por 2 semanas",
      month: "al mes",
      "3month": "por 3 meses",
    },
    adds: "Todo lo del plan gratis, y además:",
    suggested: "Sugerido",
    save: "Ahorra {amount}",
    get: "Obtener Pro por {period}",
    comeBack: "Vuelves a esta página después de ingresar.",
  },
} satisfies Translation<Messages["boardFrame"]>;
