import type { Messages } from "..";
import type { Translation } from "../../types";

// The blog's words around the articles, in Spanish; the articles are in src/lib/seo-pages/blog/articles/es/.
export default {
  crumb: "Blog",
  meta: {
    title: "Guías para buscar empleo: CV, entrevistas y plantillas",
    description:
      "Guías prácticas sobre currículum, candidaturas y entrevistas del equipo de {brand}. Cada una empieza con una plantilla, una lista o una herramienta.",
  },
  index: {
    eyebrow: "Blog",
    title: "Guías para buscar empleo",
    titleEm: "con algo que usar hoy mismo.",
    intro:
      "Guías claras y prácticas sobre currículum, candidaturas y entrevistas. Cada una empieza con una plantilla, una lista o una herramienta que puedes usar enseguida.",
    latest: "Lo más reciente",
    read: "Leer la guía",
    allTitle: "Todos los artículos",
    moreTitle: "Más guías",
    feed: "Feed RSS",
  },
  article: {
    byline: "Por el equipo de {brand}",
    updated: "Actualizado el {date}",
    readTime: "{minutes} min de lectura",
    contents: "En esta página",
    top: "Plantilla",
    checklist: "Lista de control",
    copy: "Copiar plantilla",
    copied: "Copiada",
    copyWhat: "plantilla",
    copyFailed: "No se pudo copiar",
    copyFailedHint: "Selecciona el texto del recuadro y cópialo desde ahí.",
    example: "Ejemplo",
    why: "Por qué funciona",
    toolsTitle: "Pruébalo con Otto",
    faqTitle: "Preguntas frecuentes",
    relatedTitle: "Sigue leyendo",
  },
  tools: {
    resumeChecker: {
      title: "Revisor de currículum",
      text: "Sube tu currículum en PDF o Word para ver el texto que extrae el software de selección y qué comprobaciones del archivo pasa. Sin cuenta.",
    },
    jobMatch: {
      title: "Compatibilidad con la oferta",
      text: "Pega tu currículum y una oferta de empleo para ver qué habilidades pide la oferta y cuáles muestra tu currículum.",
    },
    bulletChecker: {
      title: "Revisor de logros del CV",
      text: "Pega las líneas de tu currículum para ver cuáles empiezan flojas, no dicen un resultado o usan frases hechas.",
    },
    aiResumeCheck: {
      title: "¿Tu CV suena a IA?",
      text: "Pega tu currículum para ver qué líneas suenan a texto genérico de IA y cómo hacer que suenen a ti.",
    },
    scamCheck: {
      title: "Detector de ofertas falsas",
      text: "Pega una oferta o un mensaje para ver las señales de un empleo falso antes de responder.",
    },
  },
  freeTools: {
    title: "Del blog",
    text: "Guías prácticas del equipo de {brand}, cada una con una plantilla o una lista que puedes copiar.",
    all: "Todos los artículos",
  },
} satisfies Translation<Messages["blog"]>;
