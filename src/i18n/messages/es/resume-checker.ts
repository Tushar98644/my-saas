import type { Messages } from "..";
import type { Translation } from "../../types";

// The free resume checker page and its tool, in Spanish (tú); each check's own words are in file-checks.ts.
export default {
  meta: {
    title: "Revisor de currículum gratis: lo que ve el software",
    description:
      "Sube tu currículum en PDF o Word y mira qué texto saca el software de selección y qué revisiones pasa, puede mejorar o no pasa. Sin cuenta ni correo.",
  },
  toolName: "Revisor de currículum de {brand}",
  eyebrow: "Gratis. Sin cuenta ni correo",
  title: "Revisor de currículum gratis:",
  titleEm: "mira cómo lee tu archivo el software de selección",
  intro:
    "Sube tu currículum en PDF o Word. El revisor saca su texto como lo hace la mayoría del software de selección y hace {count} revisiones al archivo. Cada una pasa, puede mejorar o hay que corregirla. Sin una nota única.",
  tool: {
    label: "Elige el archivo de tu currículum para revisarlo",
    drop: "Suelta aquí tu currículum o haz clic para elegirlo",
    formats: "PDF o Word (.docx), hasta {size} y {pages} páginas",
    reading: "Revisando {name}…",
    kept: "Tu archivo va a nuestro servidor para leer su texto, se revisa con reglas fijas, sin IA, y luego se descarta. No lo guardamos.",
    failed: "Algo salió mal al revisar ese archivo. Inténtalo de nuevo en un minuto.",
    limited: "Ya usaste las revisiones gratis de hoy",
    report: {
      title: "Lo que ve el software de selección en {name}",
      again: "Revisar otro archivo",
    },
    builder: {
      title: "Corrige lo que encontró el revisor",
      body: "El estudio gratuito lee este archivo y muestra estas revisiones junto a tu currículum. Corrige líneas a mano o con Otto ({fixes} correcciones de línea al mes gratis) y luego descarga un PDF limpio. También te muestra empleos abiertos que encajan con este currículum, sin cuenta.",
      cta: "Corregir en el estudio",
      failed: "El estudio no se abrió. Revisa tu conexión e inténtalo de nuevo.",
    },
  },
  checks: {
    title: "Lo que revisa",
    intro:
      "{count} revisiones del archivo en sí, las mismas que hace el estudio con cada archivo que subes. Cada una dice qué encontró y cómo corregirlo.",
  },
  faqTitle: "Preguntas sobre el revisor",
  faq: {
    looksAt: {
      question: "¿Qué revisa?",
      answer:
        "El archivo en sí: si el software de selección puede sacar su texto, si encuentra tu correo y tu teléfono en el texto principal y no solo en el encabezado o el pie de página, si encuentra títulos de sección claros y si columnas, tablas, cuadros de texto, imágenes o caracteres de iconos estorban. También mira el formato de las fechas, la extensión y las viñetas.",
    },
    noScore: {
      question: "¿Por qué no hay puntuación?",
      answer:
        "Un solo número diría más de lo que sabe una revisión del archivo. Cada sistema de selección lee y ordena los currículums a su manera, así que el revisor te muestra cada revisión y el texto que sacó, y te deja juzgar a ti. Para una puntuación de compatibilidad sobre 100 frente a una oferta, con cada punto a la vista, usa la verificación de compatibilidad gratis.",
    },
    readText: {
      question: "¿Qué es “Lo que lee el software”?",
      answer:
        "El texto que el revisor sacó de tu archivo, línea por línea, en el orden en que lo leyó. La mayoría de los sistemas de selección sacan el texto de forma muy parecida, aunque los sistemas reales varían un poco. Si ahí falta algo o está fuera de orden, vale la pena corregirlo.",
    },
    stored: {
      question: "¿Se guarda mi archivo?",
      answer:
        "No. Tu archivo va a nuestro servidor para leer su texto, se revisa con reglas fijas, sin IA, y luego se descarta. Solo anotamos datos como su tamaño y número de páginas, para que el servicio funcione. No necesitas cuenta ni correo.",
    },
    free: {
      question: "¿De verdad es gratis?",
      answer:
        "Sí. Sin cuenta, sin correo y sin tarjeta. Para que siga gratis para todos, un dispositivo puede revisar hasta {checks} archivos al día.",
    },
    files: {
      question: "¿Qué archivos puede leer?",
      answer:
        "Archivos PDF y Word (.docx) de hasta {size} y {pages} páginas. Un PDF escaneado o una foto de un currículum no tiene texto que el software de selección pueda leer, y el revisor te lo dice.",
    },
    jobMatch: {
      question: "¿Compara mi currículum con una oferta?",
      answer:
        "No, este revisa el archivo. Para ver qué habilidades nombra una oferta y cuáles muestra tu currículum, usa la <link>verificación de compatibilidad</link> gratuita.",
    },
    next: {
      question: "¿Qué pasa después de la revisión?",
      answer:
        "Nada, salvo que tú quieras. “Corregir en el estudio” abre el estudio gratuito con tu archivo, donde puedes corregir líneas a mano o con Otto y descargar un PDF limpio. Otto también encuentra cada día empleos que encajan con tu currículum. Mira <link>qué incluye Pro</link>.",
    },
  },
  closing: {
    otto: "Otto, la nutria, leyendo un currículum",
    title: "¿Tu currículum está listo? Busca empleos que encajen.",
    cta: "Ver empleos que encajan con tu currículum",
    note: "Otto encuentra cada día empleos que encajan con tu currículum.",
  },
} satisfies Translation<Messages["resumeChecker"]>;
