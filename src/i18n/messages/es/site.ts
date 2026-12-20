import type { Messages } from "..";
import type { Translation } from "../../types";

// Header, footer, navigation, the language hint and the 404 page, in Spanish.
export default {
  nav: {
    label: "Principal",
    jobs: "Empleos",
    companies: "Empresas",
    salaries: "Sueldos",
    map: "Mapa",
    tools: "Herramientas",
    pricing: "Precios",
    signIn: "Ingresar",
    dashboard: "Panel",
    menu: "Menú",
  },
  checkMyResume: "Añadir mi currículum",
  // At the end of every tool's page: three more tools, then the way back to all of them.
  moreTools: { title: "Más herramientas", all: "Ver todas las herramientas" },
  footer: {
    label: "Pie de página",
    groups: {
      product: "Producto",
      legal: "Legal",
    },
    links: {
      resumeBuilder: "Creador de currículum",
      jobMatch: "Verificación de compatibilidad",
      freeTools: "Herramientas gratis",
      applicationTracker: "Seguimiento de postulaciones",
      pricing: "Precios",
      resumeExamples: "Ejemplos de currículum",
      resumeTemplates: "Plantillas de currículum",
      atsGuides: "Guías de ATS",
      comparisons: "Comparativas",
      blog: "Blog",
      jobLists: "Empleos por puesto y lugar",
      startupJobs: "Empleos en startups",
      hiringReport: "Informe de contratación en startups",
      students: "Para estudiantes",
      privacy: "Privacidad",
      terms: "Términos",
      refunds: "Reembolsos",
      acceptableUse: "Uso aceptable",
    },
    payments: "Pagos con {merchant}",
    language: "Idioma",
  },
  languageHint: {
    text: "Esta página también está en español.",
    link: "Leer en español",
    dismiss: "Cerrar",
  },
  notFound: {
    title: "Página no encontrada",
    otto: "Otto, la nutria, con cara de preocupación",
    text: "Busqué por todas partes, pero esta página no está aquí. Puede que el enlace sea antiguo o esté mal escrito.",
    home: "Ir a la página de inicio",
  },
} satisfies Translation<Messages["site"]>;
