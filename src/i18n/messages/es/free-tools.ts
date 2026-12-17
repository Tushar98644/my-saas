import type { Messages } from "..";
import type { Translation } from "../../types";

// The free tools hub, in Spanish; button names in Claude and ChatGPT stay as those apps show them.
export default {
  meta: {
    title: "Herramientas gratis para buscar empleo, sin cuenta",
    description:
      "Herramientas gratis para tu búsqueda de empleo, sin cuenta: revisa tu currículum y sus líneas, compáralo con una oferta y usa plantillas y ejemplos gratis.",
    baseDescription:
      "Herramientas gratis para tu búsqueda de empleo, sin cuenta: compara tu currículum con una oferta y usa plantillas y ejemplos de currículum gratis por puesto.",
  },
  crumb: "Herramientas gratis",
  eyebrow: "Sin cuenta ni tarjeta",
  title: "Herramientas gratis para",
  titleEm: "tu búsqueda de empleo",
  intro:
    "Revisa tu currículum, prueba sus líneas y compáralo con una oferta de empleo. Las herramientas de esta página funcionan sin cuenta y sin tarjeta.",
  baseIntro:
    "Compara tu currículum con una oferta de empleo y usa plantillas y ejemplos gratis. Las herramientas de esta página funcionan sin cuenta y sin tarjeta.",
  seekersTitle: "Para quienes buscan empleo",
  hiringTitle: "Para fundadores y equipos de selección",
  comesWith: "Incluido en {pro}",
  tools: {
    resumeChecker: {
      name: "Revisor de currículum",
      text: "Sube tu currículum para ver el texto que el software de selección lee de él, con un motivo claro para cada problema.",
    },
    bulletChecker: {
      name: "Revisor de líneas del currículum",
      text: "Pega las líneas de tu currículum para ver cuáles empiezan débiles, no tienen una cifra o un resultado, o son demasiado largas.",
    },
    aiResumeCheck: {
      name: "¿Mi currículum suena a IA?",
      text: "Pega tu currículum para ver las palabras y hábitos que lo hacen sonar escrito por un chatbot, con el motivo de cada uno.",
    },
    jobMatch: {
      name: "Verificación de compatibilidad",
      text: "Pega tu currículum y una oferta o su enlace para ver qué habilidades de la oferta muestra tu currículum.",
    },
    resumeTemplates: {
      name: "Plantillas de currículum",
      text: "{freeFormats} se descargan gratis en PDF, sin cuenta. Los otros {proCount} formatos vienen con {pro}.",
    },
    resumeExamples: {
      name: "Ejemplos de currículum",
      text: "{count} ejemplos completos de currículum por puesto, cada uno con líneas más fuertes, habilidades y errores comunes.",
    },
    salaryCalculator: {
      name: "Calculadora de sueldo a pago por hora",
      text: "Convierte un sueldo anual en pago por hora, semana o mes, o un pago por hora en sueldo, con tus propias horas.",
    },
    resignationLetter: {
      name: "Generador de carta de renuncia",
      text: "Escribe tu puesto, tu empresa y tu último día, elige un tono y copia una carta de renuncia breve y cordial.",
    },
    twoWeeksNotice: {
      name: "Carta de renuncia con dos semanas de aviso",
      text: "El último día ya está puesto dos semanas después: elige un tono y copia una carta de renuncia breve y cordial.",
    },
    noticePeriod: {
      name: "Calculadora de preaviso",
      text: "Indica el día en que renuncias y tu preaviso para ver tu último día de trabajo y los días laborables que quedan.",
    },
    interviewEmail: {
      name: "Correos tras una entrevista",
      text: "Escribe un agradecimiento tras la entrevista, un seguimiento si no responden o una consulta sobre tu candidatura, y cópialo.",
    },
    scamCheck: {
      name: "¿Esta oferta es una estafa?",
      text: "Pega una oferta o un mensaje de un reclutador para ver las señales de alerta de los empleos falsos y qué comprobar antes de responder.",
    },
    jobPostChecker: {
      name: "Revisor de ofertas de empleo",
      text: "Pega una oferta para ver cómo la experiencia y las habilidades que pide se comparan con ofertas abiertas parecidas.",
    },
    hiringSignals: {
      name: "Señales de contratación",
      text: "Mira qué empresas están contratando ahora para un puesto o una habilidad, contado en sus propias páginas de empleo.",
    },
  },
  chrome: {
    title: "Otto para Chrome",
    intro:
      "Otto compara las ofertas de empleo con tu currículum, en la misma página donde las lees.",
    free: "Gratis: la insignia de Otto en cada oferta, la compatibilidad de habilidades y Guardar en tu tablero.",
    pro: "Con {pro} y {max}: la revisión del permiso de trabajo, Rellenar con Otto, que completa formularios de postulación con tu currículum, y Redactar con Otto, que escribe respuestas a sus preguntas.",
    submit: "Otto nunca pulsa Enviar. Tú revisas cada formulario y lo envías.",
    account: "Necesita una cuenta gratis de {brand}.",
    cta: "Añadir a Chrome",
    soon: "Pronto en Chrome Web Store.",
    newTab: "(se abre en una pestaña nueva)",
    summary:
      "Una extensión de Chrome que compara las ofertas de empleo con tu currículum en la misma página. La insignia, la compatibilidad y Guardar son gratis; la revisión del permiso de trabajo, Rellenar con Otto y Redactar con Otto vienen con {pro} y {max}.",
  },
  mcp: {
    title: "Otto Jobs en Claude y ChatGPT",
    intro:
      "Otto Jobs es un conector gratis y de solo lectura para asistentes de IA. Pide ofertas abiertas con tus propias palabras, y cada respuesta enlaza a la oferta original. Sin iniciar sesión.",
    url: "URL del servidor",
    claude: {
      one: "Abre Configuración, luego Connectors, y elige “Add custom connector”.",
      two: "Pega la URL del servidor y deja la autenticación vacía.",
      three: "En un chat, actívalo desde el menú +, en Connectors.",
      team: "En un plan Team o Enterprise, lo añade un Owner.",
    },
    claudeCode: "En Claude Code, ejecuta:",
    chatgpt: {
      one: "Abre chatgpt.com/plugins, elige + y luego “Add custom MCP server”.",
      two: "Pega la URL del servidor y elige sin autenticación.",
      three: "Elige “Create as a plugin”.",
      plans: "ChatGPT no dice qué planes permiten servidores propios.",
    },
    never:
      "Nunca muestra descripciones de puestos: cada resultado nombra su fuente y enlaza a la oferta original.",
    listed: "Aparece en",
  },
  faqTitle: "Preguntas",
  faq: {
    account: {
      question: "¿Necesito una cuenta para estas herramientas?",
      answer:
        "No. Las herramientas de esta página funcionan sin cuenta y sin tarjeta, salvo las marcadas con {pro}. Otto para Chrome necesita una cuenta gratis.",
    },
    score: {
      question: "¿Las herramientas le ponen una puntuación a mi currículum?",
      answer:
        "No. Cada revisión da un motivo claro en lugar de una nota sobre 100, y ninguna puede prometer una entrevista.",
    },
    mcp: {
      question: "¿Qué hace Otto Jobs en Claude o ChatGPT?",
      answer:
        "Busca las ofertas abiertas en Otto por puesto, habilidad, empresa o lugar, y devuelve las más nuevas con enlaces a las ofertas originales. Es de solo lectura y no necesita iniciar sesión.",
    },
  },
} satisfies Translation<Messages["freeTools"]>;
